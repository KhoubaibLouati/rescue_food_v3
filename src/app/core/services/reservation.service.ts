import { Injectable, computed, inject } from '@angular/core';
import { ActionResult, failure, success } from '../models/action-result.model';
import { Reservation, ReservationDetails } from '../models/reservation.model';
import { ContactInfo, User } from '../models/user.model';
import { isAvailable } from '../utils/offer.utils';
import { toPublic } from '../utils/user.utils';
import { MockDbService } from './mock-db.service';

/**
 * Everything about reservations.
 *
 * Rules (decided for the project):
 *  - The quantity is taken from the offer IMMEDIATELY when an association asks.
 *  - If the donor refuses, or the association cancels, the quantity goes back.
 *  - Phone and address are shared only after the donor confirms.
 *
 * With Supabase, reserve / refuse / cancel become Postgres functions so that two
 * associations can never take the same food at the same time.
 */
@Injectable({ providedIn: 'root' })
export class ReservationService {
  private db = inject(MockDbService);

  /** Every reservation with its offer, donor and association, newest first. */
  readonly details = computed<ReservationDetails[]>(() => {
    const users = this.db.users();
    const offers = this.db.offers();
    const result: ReservationDetails[] = [];
    for (const r of this.db.reservations()) {
      const offer = offers.find((o) => o.id === r.offerId);
      const association = users.find((u) => u.id === r.associationId);
      const donor = offer ? users.find((u) => u.id === offer.donorId) : undefined;
      if (offer && association && donor) {
        result.push({ ...r, offer, donor: toPublic(donor), association: toPublic(association) });
      }
    }
    return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });

  forAssociation(associationId: string): ReservationDetails[] {
    return this.details().filter((r) => r.associationId === associationId);
  }

  forDonor(donorId: string): ReservationDetails[] {
    return this.details().filter((r) => r.offer.donorId === donorId);
  }

  /**
   * Phone / address of the OTHER side, or null while the reservation is not confirmed.
   * Screens must always go through this method to show contact details.
   */
  contactFor(reservation: ReservationDetails, viewer: 'donor' | 'association'): ContactInfo | null {
    if (reservation.status !== 'confirmed' && reservation.status !== 'collected') return null;
    const otherId = viewer === 'association' ? reservation.donor.id : reservation.association.id;
    const other = this.db.users().find((u) => u.id === otherId);
    return other ? { phone: other.phone, address: other.address, city: other.city } : null;
  }

  /** An association asks for a quantity. The quantity is reserved right away. */
  reserve(offerId: string, association: User, quantity: number, message: string): ActionResult {
    if (association.role !== 'association') return failure('Seules les associations peuvent réserver.');
    const offer = this.db.offers().find((o) => o.id === offerId);
    if (!offer || !isAvailable(offer)) return failure('Cette offre n’est plus disponible.');
    if (!Number.isInteger(quantity) || quantity < 1) return failure('Indiquez une quantité valide.');
    if (quantity > offer.availableQuantity) {
      return failure(`Il ne reste que ${offer.availableQuantity} portions.`);
    }

    const now = new Date().toISOString();
    const reservation: Reservation = {
      id: this.db.newId('r'),
      offerId,
      associationId: association.id,
      quantity,
      status: 'pending',
      message: message.trim(),
      createdAt: now,
      updatedAt: now,
    };
    this.db.offers.update((list) =>
      list.map((o) => (o.id === offerId ? { ...o, availableQuantity: o.availableQuantity - quantity } : o)),
    );
    this.db.reservations.update((list) => [reservation, ...list]);
    return success(reservation.id);
  }

  /** The donor accepts a pending request. */
  confirm(id: string, donorId: string): ActionResult {
    const r = this.findForDonor(id, donorId);
    if (!r) return failure('Réservation introuvable.');
    if (r.status !== 'pending') return failure('Cette réservation n’est plus en attente.');
    this.setStatus(id, 'confirmed');
    return success(id);
  }

  /** The donor refuses a pending request. The quantity goes back to the offer. */
  refuse(id: string, donorId: string): ActionResult {
    const r = this.findForDonor(id, donorId);
    if (!r) return failure('Réservation introuvable.');
    if (r.status !== 'pending') return failure('Cette réservation n’est plus en attente.');
    this.setStatus(id, 'refused');
    this.giveBack(r);
    return success(id);
  }

  /** The donor confirms that the association came and took the food. */
  markCollected(id: string, donorId: string): ActionResult {
    const r = this.findForDonor(id, donorId);
    if (!r) return failure('Réservation introuvable.');
    if (r.status !== 'confirmed') return failure('Seule une réservation confirmée peut être récupérée.');
    this.setStatus(id, 'collected');
    return success(id);
  }

  /** The association cancels a pending or confirmed reservation. */
  cancel(id: string, associationId: string): ActionResult {
    const r = this.db.reservations().find((x) => x.id === id && x.associationId === associationId);
    if (!r) return failure('Réservation introuvable.');
    if (r.status !== 'pending' && r.status !== 'confirmed') {
      return failure('Cette réservation ne peut plus être annulée.');
    }
    this.setStatus(id, 'cancelled');
    this.giveBack(r);
    return success(id);
  }

  private findForDonor(id: string, donorId: string): Reservation | undefined {
    const r = this.db.reservations().find((x) => x.id === id);
    const offer = r ? this.db.offers().find((o) => o.id === r.offerId) : undefined;
    return r && offer?.donorId === donorId ? r : undefined;
  }

  private setStatus(id: string, status: Reservation['status']): void {
    const updatedAt = new Date().toISOString();
    this.db.reservations.update((list) => list.map((r) => (r.id === id ? { ...r, status, updatedAt } : r)));
  }

  private giveBack(r: Reservation): void {
    this.db.offers.update((list) =>
      list.map((o) =>
        o.id === r.offerId
          ? { ...o, availableQuantity: Math.min(o.totalQuantity, o.availableQuantity + r.quantity) }
          : o,
      ),
    );
  }
}
