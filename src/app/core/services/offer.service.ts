import { Injectable, computed, inject, signal } from '@angular/core';
import { ActionResult, failure, success } from '../models/action-result.model';
import { Offer, OfferFormData } from '../models/offer.model';
import { isAvailable } from '../utils/offer.utils';
import { OfferRow, mapOffer } from '../utils/supabase-mappers';
import { SupabaseService } from './supabase.service';

const OFFER_COLUMNS =
  'id,donor_id,title,description,category,image_url,total_quantity,available_quantity,pickup_deadline,maps_url,city,status,created_at,donor:profiles!offers_donor_id_fkey(name,active)';

/** Everything about offers: list, create, edit, close, delete, moderate. */
@Injectable({ providedIn: 'root' })
export class OfferService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly offers = signal<Offer[]>([]);
  private readonly donorNames = signal<Record<string, string>>({});

  /** Updated every minute so offers disappear from the list when their deadline passes. */
  private readonly now = signal(Date.now());

  /** The public list: only offers that can still be reserved, soonest deadline first. */
  readonly publicOffers = computed(() =>
    this.offers()
      .filter((offer) => isAvailable(offer, this.now()))
      .sort((a, b) => a.pickupDeadline.localeCompare(b.pickupDeadline)),
  );

  constructor() {
    setInterval(() => this.now.set(Date.now()), 60_000);
  }

  async loadPublic(): Promise<void> {
    const { data, error } = await this.supabase
      .from('offers')
      .select(OFFER_COLUMNS)
      .eq('status', 'open')
      .gt('available_quantity', 0)
      .gt('pickup_deadline', new Date().toISOString())
      .eq('donor.active', true)
      .order('pickup_deadline')
      .returns<OfferRow[]>();
    if (error) throw new Error(`Impossible de charger les offres : ${error.message}`);
    this.replaceOffers(data);
  }

  async loadAll(): Promise<void> {
    const { data, error } = await this.supabase
      .from('offers')
      .select(OFFER_COLUMNS)
      .order('created_at', { ascending: false })
      .returns<OfferRow[]>();
    if (error) throw new Error(`Impossible de charger les offres : ${error.message}`);
    this.replaceOffers(data);
  }

  async loadByDonor(donorId: string): Promise<void> {
    const { data, error } = await this.supabase
      .from('offers')
      .select(OFFER_COLUMNS)
      .eq('donor_id', donorId)
      .order('created_at', { ascending: false })
      .returns<OfferRow[]>();
    if (error) throw new Error(`Impossible de charger vos offres : ${error.message}`);
    this.replaceOffers(data);
  }

  async loadById(id: string): Promise<Offer | undefined> {
    const { data, error } = await this.supabase
      .from('offers')
      .select(OFFER_COLUMNS)
      .eq('id', id)
      .maybeSingle()
      .returns<OfferRow | null>();
    if (error) throw new Error(`Impossible de charger cette offre : ${error.message}`);
    if (!data) return undefined;
    this.cacheOffer(data);
    return mapOffer(data);
  }

  getById(id: string): Offer | undefined {
    return this.offers().find((offer) => offer.id === id);
  }

  byDonor(donorId: string): Offer[] {
    return this.offers()
      .filter((offer) => offer.donorId === donorId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  all(): Offer[] {
    return [...this.offers()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  donorName(offer: Offer): string {
    return this.donorNames()[offer.donorId] ?? 'Donateur';
  }

  async create(donorId: string, data: OfferFormData): Promise<ActionResult> {
    const { data: created, error } = await this.supabase
      .from('offers')
      .insert({
        donor_id: donorId,
        title: data.title,
        description: data.description,
        category: data.category,
        image_url: data.imageUrl,
        total_quantity: data.totalQuantity,
        available_quantity: data.totalQuantity,
        pickup_deadline: data.pickupDeadline,
        maps_url: data.mapsUrl,
        city: data.city,
      })
      .select('id')
      .single();
    if (error) return failure(error.message);
    return this.refreshAfterAction(() => this.loadByDonor(donorId), created.id);
  }

  /** Only the owner can edit. The database guard preserves reserved quantity. */
  async update(id: string, donorId: string, data: OfferFormData): Promise<ActionResult> {
    const { data: updated, error } = await this.supabase
      .from('offers')
      .update({
        title: data.title,
        description: data.description,
        category: data.category,
        image_url: data.imageUrl,
        total_quantity: data.totalQuantity,
        pickup_deadline: data.pickupDeadline,
        maps_url: data.mapsUrl,
        city: data.city,
      })
      .eq('id', id)
      .eq('donor_id', donorId)
      .select('id')
      .maybeSingle();
    if (error) return failure(error.message);
    if (!updated) return failure('Offre introuvable.');
    return this.refreshAfterAction(() => this.loadByDonor(donorId), id);
  }

  /** Close (stop reservations) or re-open an offer. */
  async setClosed(id: string, donorId: string, closed: boolean): Promise<ActionResult> {
    const { data, error } = await this.supabase
      .from('offers')
      .update({ status: closed ? 'closed' : 'open' })
      .eq('id', id)
      .eq('donor_id', donorId)
      .neq('status', 'hidden')
      .select('id')
      .maybeSingle();
    if (error) return failure(error.message);
    if (!data) return failure('Offre introuvable ou masquée par l’administration.');
    return this.refreshAfterAction(() => this.loadByDonor(donorId), id);
  }

  /** The database foreign key prevents deleting offers with reservations. */
  async remove(id: string, donorId: string): Promise<ActionResult> {
    const { data, error } = await this.supabase
      .from('offers')
      .delete()
      .eq('id', id)
      .eq('donor_id', donorId)
      .select('id')
      .maybeSingle();
    if (error) return failure(error.message);
    if (!data) return failure('Offre introuvable.');
    return this.refreshAfterAction(() => this.loadByDonor(donorId));
  }

  /** Admin moderation: hide an offer, or show it again. */
  async setHidden(id: string, hidden: boolean): Promise<ActionResult> {
    const { data, error } = await this.supabase
      .from('offers')
      .update({ status: hidden ? 'hidden' : 'open' })
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) return failure(error.message);
    if (!data) return failure('Offre introuvable.');
    return this.refreshAfterAction(() => this.loadAll(), id);
  }

  private replaceOffers(rows: OfferRow[]): void {
    this.offers.set(rows.map(mapOffer));
    this.donorNames.set(
      Object.fromEntries(rows.map((row) => [row.donor_id, row.donor?.name ?? 'Donateur'])),
    );
  }

  private cacheOffer(row: OfferRow): void {
    this.offers.update((offers) => [mapOffer(row), ...offers.filter((offer) => offer.id !== row.id)]);
    this.donorNames.update((names) => ({ ...names, [row.donor_id]: row.donor?.name ?? 'Donateur' }));
  }

  private async refreshAfterAction(refresh: () => Promise<void>, id?: string): Promise<ActionResult> {
    try {
      await refresh();
      return success(id);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'erreur inconnue';
      return failure(`Action effectuée, mais l’actualisation a échoué : ${message}`);
    }
  }
}
