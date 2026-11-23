import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ReservationDetails } from '../../core/models/reservation.model';
import { ReservationService } from '../../core/services/reservation.service';
import { StatusBadgeComponent } from './status-badge.component';

/**
 * One reservation, used by the donor space AND the association space.
 * Action buttons are placed inside the tag (<ng-content>).
 * Contact details only appear once the reservation is confirmed.
 */
@Component({
  selector: 'app-reservation-card',
  imports: [DatePipe, RouterLink, StatusBadgeComponent],
  template: `
    <div class="card p-5">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <a [routerLink]="['/offers', reservation().offer.id]" class="font-display font-semibold text-slate-900 hover:text-brand-700">
            {{ reservation().offer.title }}
          </a>
          <p class="text-sm text-slate-500">
            @if (viewer() === 'donor') {
              Demandé par <strong>{{ reservation().association.name }}</strong> ({{ reservation().association.city }})
            } @else {
              Donateur : <strong>{{ reservation().donor.name }}</strong> ({{ reservation().donor.city }})
            }
          </p>
        </div>
        <app-status-badge [status]="reservation().status" />
      </div>

      <p class="mt-3 text-sm text-slate-700">
        <strong>{{ reservation().quantity }}</strong> portions · demandé le {{ reservation().createdAt | date: 'dd/MM/yyyy HH:mm' }}
      </p>
      @if (reservation().message) {
        <p class="mt-2 rounded-lg bg-slate-50 p-3 text-sm italic text-slate-600">« {{ reservation().message }} »</p>
      }

      @if (contact(); as c) {
        <div class="mt-3 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-slate-700">
          <p class="font-semibold text-brand-800">Coordonnées</p>
          <p>📞 {{ c.phone }}</p>
          <p>📍 {{ c.address }}, {{ c.city }}</p>
        </div>
      } @else if (reservation().status === 'pending') {
        <p class="mt-3 text-xs text-slate-400">🔒 Le téléphone et l’adresse seront visibles après la confirmation du donateur.</p>
      }

      <div class="mt-4 flex flex-wrap gap-2"><ng-content /></div>
    </div>
  `,
})
export class ReservationCardComponent {
  private reservations = inject(ReservationService);

  readonly reservation = input.required<ReservationDetails>();
  /** Who is looking at the card: decides which contact is shown. */
  readonly viewer = input.required<'donor' | 'association'>();

  protected readonly contact = computed(() => this.reservations.contactFor(this.reservation(), this.viewer()));
}
