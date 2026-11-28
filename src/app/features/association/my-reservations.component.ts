import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ReservationService } from '../../core/services/reservation.service';
import { ToastService } from '../../core/services/toast.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ReservationCardComponent } from '../../shared/components/reservation-card.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { PageBackgroundComponent } from '../../shared/components/page-background.component';

type Filter = 'all' | 'active' | 'done';

@Component({
  selector: 'app-my-reservations',
  imports: [RouterLink, EmptyStateComponent, ReservationCardComponent, StatCardComponent, PageBackgroundComponent],
  templateUrl: './my-reservations.component.html',
})
export class MyReservationsComponent {
  private auth = inject(AuthService);
  private reservationService = inject(ReservationService);
  private toast = inject(ToastService);

  protected readonly user = this.auth.currentUser;
  protected readonly filter = signal<Filter>('all');

  protected readonly filters: { value: Filter; label: string }[] = [
    { value: 'all', label: 'Toutes' },
    { value: 'active', label: 'En cours' },
    { value: 'done', label: 'Terminées' },
  ];

  private readonly mine = computed(() => this.reservationService.forAssociation(this.user()!.id));

  protected readonly shown = computed(() => {
    const active = ['pending', 'confirmed'];
    switch (this.filter()) {
      case 'active':
        return this.mine().filter((r) => active.includes(r.status));
      case 'done':
        return this.mine().filter((r) => !active.includes(r.status));
      default:
        return this.mine();
    }
  });

  protected readonly counts = computed(() => ({
    pending: this.mine().filter((r) => r.status === 'pending').length,
    confirmed: this.mine().filter((r) => r.status === 'confirmed').length,
    collected: this.mine().filter((r) => r.status === 'collected').length,
  }));

  protected cancel(id: string): void {
    if (!confirm('Annuler cette réservation ? La quantité sera remise à disposition.')) return;
    const result = this.reservationService.cancel(id, this.user()!.id);
    if (result.ok) this.toast.success('Réservation annulée.');
    else this.toast.error(result.error ?? 'Annulation impossible.');
  }
}
