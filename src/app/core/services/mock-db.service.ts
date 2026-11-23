import { Injectable, effect, signal } from '@angular/core';
import { createSeedData, SeedData } from '../data/mock-data';
import { Offer } from '../models/offer.model';
import { Reservation } from '../models/reservation.model';
import { User } from '../models/user.model';

const STORAGE_KEY = 'rescue-food-db-v1';

/**
 * The FAKE database. It keeps three lists in memory and saves them in the browser
 * (localStorage) so the data survives a page refresh.
 *
 * Only the other services talk to this one. When we move to Supabase, this file
 * is the part we replace; the screens do not change.
 */
@Injectable({ providedIn: 'root' })
export class MockDbService {
  readonly users = signal<User[]>([]);
  readonly offers = signal<Offer[]>([]);
  readonly reservations = signal<Reservation[]>([]);

  constructor() {
    this.apply(this.load() ?? createSeedData());
    // Save automatically every time one of the lists changes.
    effect(() => this.save());
  }

  /** Throws everything away and goes back to the demo data. */
  reset(): void {
    this.apply(createSeedData());
  }

  /** Small helper to create ids such as "o-lx3k2a9f". */
  newId(prefix: string): string {
    return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  }

  private apply(data: SeedData): void {
    this.users.set(data.users);
    this.offers.set(data.offers);
    this.reservations.set(data.reservations);
  }

  private load(): SeedData | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SeedData) : null;
    } catch {
      return null; // storage blocked or corrupted: start from the demo data
    }
  }

  private save(): void {
    const data: SeedData = {
      users: this.users(),
      offers: this.offers(),
      reservations: this.reservations(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* storage full or blocked: the app still works, just without saving */
    }
  }
}
