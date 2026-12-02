import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';

interface StatsUserRow {
  role: 'donor' | 'association' | 'admin';
}

interface StatsOfferRow {
  status: 'open' | 'closed' | 'hidden';
  available_quantity: number;
  pickup_deadline: string;
}

interface StatsReservationRow {
  status: 'pending' | 'confirmed' | 'refused' | 'cancelled' | 'collected';
  quantity: number;
}

export interface PlatformStats {
  donors: number;
  associations: number;
  totalOffers: number;
  activeOffers: number;
  pendingReservations: number;
  donations: number;
  mealsSaved: number;
}

/** Numbers shown on the home page and the admin dashboard. */
@Injectable({ providedIn: 'root' })
export class StatsService {
  private readonly supabase = inject(SupabaseService).client;
  readonly stats = signal<PlatformStats | null>(null);
  readonly error = signal('');

  async refresh(): Promise<void> {
    const [usersResult, offersResult, reservationsResult] = await Promise.all([
      this.supabase.from('profiles').select('role').returns<StatsUserRow[]>(),
      this.supabase
        .from('offers')
        .select('status,available_quantity,pickup_deadline')
        .returns<StatsOfferRow[]>(),
      this.supabase.from('reservations').select('status,quantity').returns<StatsReservationRow[]>(),
    ]);

    const error = usersResult.error ?? offersResult.error ?? reservationsResult.error;
    if (error) {
      this.stats.set(null);
      this.error.set(`Statistiques indisponibles : ${error.message}`);
      return;
    }

    const users = usersResult.data;
    const offers = offersResult.data;
    const reservations = reservationsResult.data;
    if (!users || !offers || !reservations) {
      this.stats.set(null);
      this.error.set('Statistiques indisponibles : réponse vide de la base de données.');
      return;
    }
    const collected = reservations.filter((reservation) => reservation.status === 'collected');
    this.stats.set({
      donors: users.filter((user) => user.role === 'donor').length,
      associations: users.filter((user) => user.role === 'association').length,
      totalOffers: offers.length,
      activeOffers: offers.filter(
        (offer) =>
          offer.status === 'open' &&
          offer.available_quantity > 0 &&
          new Date(offer.pickup_deadline).getTime() > Date.now(),
      ).length,
      pendingReservations: reservations.filter((reservation) => reservation.status === 'pending').length,
      donations: collected.length,
      mealsSaved: collected.reduce((sum, reservation) => sum + reservation.quantity, 0),
    });
    this.error.set('');
  }
}
