import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActionResult } from '../../core/models/action-result.model';
import { Offer } from '../../core/models/offer.model';
import { User } from '../../core/models/user.model';
import { OfferService } from '../../core/services/offer.service';
import { ReservationService } from '../../core/services/reservation.service';
import { StatsService } from '../../core/services/stats.service';
import { ToastService } from '../../core/services/toast.service';
import { UserService } from '../../core/services/user.service';
import { offerState } from '../../core/utils/offer.utils';
import { ROLE_LABELS } from '../../core/utils/user.utils';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { PageBackgroundComponent } from '../../shared/components/page-background.component';

type Tab = 'overview' | 'users' | 'offers';

@Component({
  selector: 'app-admin-dashboard',
  imports: [DatePipe, RouterLink, StatCardComponent, StatusBadgeComponent, PageBackgroundComponent],
  templateUrl: './admin-dashboard.component.html',
})
export class AdminDashboardComponent implements OnInit {
  private userService = inject(UserService);
  private offerService = inject(OfferService);
  private reservationService = inject(ReservationService);
  private toast = inject(ToastService);

  private readonly statsService = inject(StatsService);
  protected readonly stats = this.statsService.stats;
  protected readonly statsError = this.statsService.error;
  protected readonly loadError = signal('');
  protected readonly roleLabels = ROLE_LABELS;

  protected readonly tab = signal<Tab>('overview');
  protected readonly tabs: { value: Tab; label: string }[] = [
    { value: 'overview', label: '📊 Vue d’ensemble' },
    { value: 'users', label: '👥 Utilisateurs' },
    { value: 'offers', label: '📦 Offres' },
  ];

  // These lists are recalculated automatically whenever the data changes.
  protected readonly users = computed(() => this.userService.all());
  protected readonly offers = computed(() => this.offerService.all());
  protected readonly recentReservations = computed(() => this.reservationService.details().slice(0, 6));

  async ngOnInit(): Promise<void> {
    try {
      await Promise.all([
        this.userService.loadAll(),
        this.offerService.loadAll(),
        this.reservationService.loadAll(),
        this.statsService.refresh(),
      ]);
    } catch (error) {
      this.loadError.set(error instanceof Error ? error.message : 'Impossible de charger le tableau de bord.');
    }
  }

  protected stateOf(offer: Offer) {
    return offerState(offer);
  }

  protected donorName(offer: Offer): string {
    return this.offerService.donorName(offer);
  }

  protected async toggleUser(user: User): Promise<void> {
    const deactivating = user.active;
    if (deactivating && !confirm(`Désactiver le compte « ${user.name} » ?`)) return;
    this.notify(await this.userService.setActive(user.id, !user.active), deactivating ? 'Compte désactivé.' : 'Compte réactivé.');
  }

  protected async toggleHidden(offer: Offer): Promise<void> {
    const hiding = offer.status !== 'hidden';
    this.notify(await this.offerService.setHidden(offer.id, hiding), hiding ? 'Offre masquée.' : 'Offre de nouveau visible.');
  }

  private notify(result: ActionResult, successMessage: string): void {
    if (result.ok) this.toast.success(successMessage);
    else this.toast.error(result.error ?? 'Action impossible.');
  }
}
