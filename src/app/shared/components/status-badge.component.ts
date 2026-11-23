import { Component, computed, input } from '@angular/core';
import { OfferState } from '../../core/models/offer.model';
import { ReservationStatus } from '../../core/models/reservation.model';
import { BADGES } from '../../core/utils/offer.utils';

/** Colored label for an offer state or a reservation status. */
@Component({
  selector: 'app-status-badge',
  template: `<span class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold" [class]="badge().css">{{ badge().label }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<OfferState | ReservationStatus>();
  protected readonly badge = computed(() => BADGES[this.status()]);
}
