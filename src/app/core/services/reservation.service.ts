import { Injectable, inject, signal } from '@angular/core';
import { ActionResult, failure, success } from '../models/action-result.model';
import { Offer } from '../models/offer.model';
import { Reservation, ReservationDetails, ReservationStatus } from '../models/reservation.model';
import { ContactInfo, PublicUser, User } from '../models/user.model';
import { OfferRow, ReservationRow, mapOffer, mapReservation } from '../utils/supabase-mappers';
import { SupabaseService } from './supabase.service';

interface PublicProfileRow {
  id: string;
  name: string | null;
  city: string | null;
  business_type: string | null;
  role: PublicUser['role'];
}

interface ReservationDetailsRow extends ReservationRow {
  offer: (OfferRow & { donor: PublicProfileRow | null }) | null;
  association: PublicProfileRow | null;
}

const RESERVATION_COLUMNS =
  'id,offer_id,association_id,quantity,status,message,created_at,updated_at,offer:offers!reservations_offer_id_fkey(id,donor_id,title,description,category,image_url,total_quantity,available_quantity,pickup_deadline,maps_url,city,status,created_at,donor:profiles!offers_donor_id_fkey(id,name,city,business_type,role)),association:profiles!reservations_association_id_fkey(id,name,city,business_type,role)';

/** Everything about reservations. Stock changes stay atomic in database RPCs. */
@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly supabase = inject(SupabaseService).client;
  readonly details = signal<ReservationDetails[]>([]);

  forAssociation(associationId: string): ReservationDetails[] {
    return this.details().filter((reservation) => reservation.associationId === associationId);
  }

  forDonor(donorId: string): ReservationDetails[] {
    return this.details().filter((reservation) => reservation.offer.donorId === donorId);
  }

  async loadForAssociation(associationId: string): Promise<void> {
    await this.load('association_id', associationId);
  }

  async loadForDonor(donorId: string): Promise<void> {
    await this.load('offer.donor_id', donorId);
  }

  async loadAll(): Promise<void> {
    await this.load(undefined, undefined, false);
  }

  /** Contact details are populated only by the database's reservation_contact RPC. */
  contactFor(reservation: ReservationDetails, _viewer: 'donor' | 'association'): ContactInfo | null {
    return reservation.contactInfo ?? null;
  }

  async reserve(offerId: string, association: User, quantity: number, message: string): Promise<ActionResult> {
    if (association.role !== 'association') return failure('Seules les associations peuvent réserver.');
    if (!Number.isInteger(quantity) || quantity < 1) return failure('Indiquez une quantité valide.');

    const { data: id, error } = await this.supabase.rpc('reserve_offer', {
      p_offer_id: offerId,
      p_quantity: quantity,
      p_message: message.trim(),
    });
    if (error) return failure(error.message);
    if (!id) return failure('La réservation a échoué.');
    return this.refreshAfterAction(() => this.loadForAssociation(association.id), id);
  }

  async confirm(id: string, donorId: string): Promise<ActionResult> {
    const { data, error } = await this.supabase
      .from('reservations')
      .update({ status: 'confirmed', updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle();
    if (error) return failure(error.message);
    if (!data) return failure('Cette réservation ne peut pas être confirmée.');
    return this.refreshAfterAction(() => this.loadForDonor(donorId), id);
  }

  async refuse(id: string, donorId: string): Promise<ActionResult> {
    const { error } = await this.supabase.rpc('refuse_reservation', { p_id: id });
    if (error) return failure(error.message);
    return this.refreshAfterAction(() => this.loadForDonor(donorId), id);
  }

  async markCollected(id: string, donorId: string): Promise<ActionResult> {
    const { data, error } = await this.supabase
      .from('reservations')
      .update({ status: 'collected', updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('status', 'confirmed')
      .select('id')
      .maybeSingle();
    if (error) return failure(error.message);
    if (!data) return failure('Seule une réservation confirmée peut être récupérée.');
    return this.refreshAfterAction(() => this.loadForDonor(donorId), id);
  }

  async cancel(id: string, associationId: string): Promise<ActionResult> {
    const { error } = await this.supabase.rpc('cancel_reservation', { p_id: id });
    if (error) return failure(error.message);
    return this.refreshAfterAction(() => this.loadForAssociation(associationId), id);
  }

  private async load(column?: string, value?: string, includeContacts = true): Promise<void> {
    let query = this.supabase.from('reservations').select(RESERVATION_COLUMNS);
    if (column && value) query = query.eq(column, value);
    const { data, error } = await query.order('created_at', { ascending: false }).returns<ReservationDetailsRow[]>();
    if (error) throw new Error(`Impossible de charger les réservations : ${error.message}`);
    const details = data.filter((row) => row.offer).map((row) => this.mapDetails(row));

    if (!includeContacts) {
      this.details.set(details);
      return;
    }

    const contacts = await Promise.all(
      details.map(async (reservation) => {
        if (reservation.status !== 'confirmed' && reservation.status !== 'collected') return reservation;
        const { data: contact, error: contactError } = await this.supabase
          .rpc('reservation_contact', { p_reservation_id: reservation.id })
          .returns<ContactInfo[]>();
        if (contactError) throw new Error(`Impossible de charger les coordonnées : ${contactError.message}`);
        if (contact !== null && !Array.isArray(contact)) {
          throw new Error('Format inattendu pour les coordonnées de réservation.');
        }
        return { ...reservation, contactInfo: contact?.[0] };
      }),
    );
    this.details.set(contacts);
  }

  private mapDetails(row: ReservationDetailsRow): ReservationDetails {
    const offer = row.offer!;
    const publicUser = (
      profile: PublicProfileRow | null,
      id: string,
      role: PublicUser['role'],
    ): PublicUser => ({
      id: profile?.id ?? id,
      name: profile?.name ?? (role === 'donor' ? 'Donateur' : 'Association'),
      city: profile?.city ?? '',
      businessType: profile?.business_type ?? '',
      role: profile?.role ?? role,
    });
    return {
      ...mapReservation(row),
      offer: mapOffer(offer),
      donor: publicUser(offer.donor ?? null, offer.donor_id, 'donor'),
      association: publicUser(row.association, row.association_id, 'association'),
    };
  }

  private async refreshAfterAction(refresh: () => Promise<void>, id: string): Promise<ActionResult> {
    try {
      await refresh();
      return success(id);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'erreur inconnue';
      return failure(`Action effectuée, mais l’actualisation a échoué : ${message}`);
    }
  }
}
