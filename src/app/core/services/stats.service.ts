import { Injectable, computed, inject } from '@angular/core';
import { isAvailable } from '../utils/offer.utils';
import { MockDbService } from './mock-db.service';

/** Numbers shown on the home page and the admin dashboard. */
@Injectable({ providedIn: 'root' })
export class StatsService {
  private db = inject(MockDbService);

  readonly stats = computed(() => {
    const users = this.db.users();
    const offers = this.db.offers();
    const reservations = this.db.reservations();
    const collected = reservations.filter((r) => r.status === 'collected');
    return {
      donors: users.filter((u) => u.role === 'donor').length,
      associations: users.filter((u) => u.role === 'association').length,
      totalOffers: offers.length,
      activeOffers: offers.filter((o) => isAvailable(o)).length,
      pendingReservations: reservations.filter((r) => r.status === 'pending').length,
      donations: collected.length,
      mealsSaved: collected.reduce((sum, r) => sum + r.quantity, 0),
    };
  });
}
