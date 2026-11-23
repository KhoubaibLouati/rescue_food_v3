import { Injectable, computed, inject, signal } from '@angular/core';
import { ActionResult, failure, success } from '../models/action-result.model';
import { Offer, OfferFormData } from '../models/offer.model';
import { isAvailable } from '../utils/offer.utils';
import { MockDbService } from './mock-db.service';

/** Everything about offers: list, create, edit, close, delete, moderate. */
@Injectable({ providedIn: 'root' })
export class OfferService {
  private db = inject(MockDbService);

  /** Updated every minute so offers disappear from the list when their deadline passes. */
  private now = signal(Date.now());

  /** The public list: only offers that can still be reserved, soonest deadline first. */
  readonly publicOffers = computed(() => {
    const now = this.now();
    const activeDonors = new Set(this.db.users().filter((u) => u.active).map((u) => u.id));
    return this.db
      .offers()
      .filter((o) => isAvailable(o, now) && activeDonors.has(o.donorId))
      .sort((a, b) => a.pickupDeadline.localeCompare(b.pickupDeadline));
  });

  constructor() {
    setInterval(() => this.now.set(Date.now()), 60_000);
  }

  getById(id: string): Offer | undefined {
    return this.db.offers().find((o) => o.id === id);
  }

  /** All the offers of one donor (including closed and expired), newest first. */
  byDonor(donorId: string): Offer[] {
    return this.db
      .offers()
      .filter((o) => o.donorId === donorId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  all(): Offer[] {
    return [...this.db.offers()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  donorName(offer: Offer): string {
    return this.db.users().find((u) => u.id === offer.donorId)?.name ?? 'Donateur';
  }

  create(donorId: string, data: OfferFormData): ActionResult {
    const offer: Offer = {
      ...data,
      id: this.db.newId('o'),
      donorId,
      availableQuantity: data.totalQuantity,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    this.db.offers.update((list) => [offer, ...list]);
    return success(offer.id);
  }

  /** Only the owner can edit. Quantity already reserved stays reserved. */
  update(id: string, donorId: string, data: OfferFormData): ActionResult {
    const offer = this.getById(id);
    if (!offer || offer.donorId !== donorId) return failure('Offre introuvable.');
    const reserved = offer.totalQuantity - offer.availableQuantity;
    if (data.totalQuantity < reserved) {
      return failure(`${reserved} portions sont déjà réservées : la quantité ne peut pas être inférieure.`);
    }
    const updated: Offer = { ...offer, ...data, availableQuantity: data.totalQuantity - reserved };
    this.db.offers.update((list) => list.map((o) => (o.id === id ? updated : o)));
    return success(id);
  }

  /** Close (stop reservations) or re-open an offer. */
  setClosed(id: string, donorId: string, closed: boolean): ActionResult {
    const offer = this.getById(id);
    if (!offer || offer.donorId !== donorId) return failure('Offre introuvable.');
    if (offer.status === 'hidden') return failure('Cette offre a été masquée par l’administration.');
    this.patch(id, { status: closed ? 'closed' : 'open' });
    return success(id);
  }

  /** Only offers that never had a reservation can be deleted; otherwise close them. */
  remove(id: string, donorId: string): ActionResult {
    const offer = this.getById(id);
    if (!offer || offer.donorId !== donorId) return failure('Offre introuvable.');
    const hasReservations = this.db.reservations().some((r) => r.offerId === id);
    if (hasReservations) {
      return failure('Cette offre a des réservations : clôturez-la au lieu de la supprimer.');
    }
    this.db.offers.update((list) => list.filter((o) => o.id !== id));
    return success();
  }

  /** Admin moderation: hide an offer from the public list, or show it again. */
  setHidden(id: string, hidden: boolean): ActionResult {
    if (!this.getById(id)) return failure('Offre introuvable.');
    this.patch(id, { status: hidden ? 'hidden' : 'open' });
    return success(id);
  }

  private patch(id: string, changes: Partial<Offer>): void {
    this.db.offers.update((list) => list.map((o) => (o.id === id ? { ...o, ...changes } : o)));
  }
}
