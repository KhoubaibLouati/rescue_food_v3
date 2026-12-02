import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActionResult } from '../../core/models/action-result.model';
import { Offer } from '../../core/models/offer.model';
import { AuthService } from '../../core/services/auth.service';
import { OfferService } from '../../core/services/offer.service';
import { ReservationService } from '../../core/services/reservation.service';
import { ToastService } from '../../core/services/toast.service';
import { offerState } from '../../core/utils/offer.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { ReservationCardComponent } from '../../shared/components/reservation-card.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { PageBackgroundComponent } from '../../shared/components/page-background.component';


@Component({
  selector: 'app-donor-dashboard',
  imports: [
    DatePipe,
    RouterLink,
    EmptyStateComponent,
    ReservationCardComponent,
    StatCardComponent,
    StatusBadgeComponent,
    PageBackgroundComponent
  ],
  templateUrl: './donor-dashboard.component.html',
})
export class DonorDashboardComponent implements OnInit {
  private auth = inject(AuthService);
  private offerService = inject(OfferService);
  private reservationService = inject(ReservationService);
  private toast = inject(ToastService);

  protected readonly user = this.auth.currentUser;
  protected readonly loadError = signal('');

  protected readonly myOffers = computed(() => this.offerService.byDonor(this.user()!.id));
  private readonly myReservations = computed(() => this.reservationService.forDonor(this.user()!.id));

  /** Requests waiting for an answer, and confirmed ones waiting for the pickup. */
  protected readonly toHandle = computed(() =>
    this.myReservations().filter((r) => r.status === 'pending' || r.status === 'confirmed'),
  );
  protected readonly history = computed(() =>
    this.myReservations().filter((r) => r.status !== 'pending' && r.status !== 'confirmed'),
  );

  protected readonly counts = computed(() => ({
    activeOffers: this.myOffers().filter((o) => offerState(o) === 'available').length,
    pending: this.myReservations().filter((r) => r.status === 'pending').length,
    collected: this.myReservations().filter((r) => r.status === 'collected').length,
  }));

  async ngOnInit(): Promise<void> {
    const donor = this.user();
    if (!donor) return;
    try {
      await Promise.all([
        this.offerService.loadByDonor(donor.id),
        this.reservationService.loadForDonor(donor.id),
      ]);
    } catch (error) {
      this.loadError.set(error instanceof Error ? error.message : 'Impossible de charger votre espace.');
    }
  }

  protected stateOf(offer: Offer) {
    return offerState(offer);
  }

  // ----- Reservation actions -----
  protected async confirm(id: string): Promise<void> {
    this.notify(await this.reservationService.confirm(id, this.user()!.id), 'Réservation confirmée. Les coordonnées sont partagées.');
  }

  protected async refuse(id: string): Promise<void> {
    if (!confirm('Refuser cette demande ?')) return;
    this.notify(await this.reservationService.refuse(id, this.user()!.id), 'Demande refusée. La quantité est remise en stock.');
  }

  protected async collected(id: string): Promise<void> {
    this.notify(await this.reservationService.markCollected(id, this.user()!.id), 'Retrait confirmé. Merci pour ce don !');
  }

  // ----- Offer actions -----
  protected async toggleClosed(offer: Offer): Promise<void> {
    const closing = offer.status === 'open';
    this.notify(
      await this.offerService.setClosed(offer.id, this.user()!.id, closing),
      closing ? 'Offre clôturée.' : 'Offre rouverte.',
    );
  }

  protected async remove(offer: Offer): Promise<void> {
    if (!confirm(`Supprimer l’offre « ${offer.title} » ?`)) return;
    this.notify(await this.offerService.remove(offer.id, this.user()!.id), 'Offre supprimée.');
  }

  private notify(result: ActionResult, successMessage: string): void {
    if (result.ok) this.toast.success(successMessage);
    else this.toast.error(result.error ?? 'Action impossible.');
  }
}
