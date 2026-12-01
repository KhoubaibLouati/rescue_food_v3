import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Offer } from '../../core/models/offer.model';
import { OfferService } from '../../core/services/offer.service';
import { CATEGORIES } from '../../core/utils/offer.utils';
import { TimeLeftPipe } from '../pipes/time-left.pipe';
import { OfferImageComponent } from './offer-image.component';

/** One offer in the list: photo, title, donor, quantity left, time left. */
@Component({
  selector: 'app-offer-card',
  imports: [RouterLink, OfferImageComponent, TimeLeftPipe],
  template: `
    <a
      [routerLink]="['/offers', offer().id]"
      class="card group flex h-full flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
    >
      <div class="relative h-44">
        <app-offer-image [imageUrl]="offer().imageUrl" [category]="offer().category" [alt]="offer().title" />
        <span class="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow">
          {{ category().emoji }} {{ category().label }}
        </span>
      </div>
      <div class="flex flex-1 flex-col gap-2 p-4">
        <h3 class="font-display text-base font-semibold text-slate-900 group-hover:text-brand-700 dark:text-white">{{ offer().title }}</h3>
        <p class="text-sm text-slate-500 dark:text-slate-400">{{ donorName() }} · 📍 {{ offer().city }}</p>
        <div class="mt-auto flex items-center justify-between pt-2 text-sm">
          <span class="rounded-full bg-brand-100 px-2.5 py-1 font-semibold text-brand-800">
            {{ offer().availableQuantity }} portions
          </span>
          <span class="font-medium text-sun-600">⏱ {{ offer().pickupDeadline | timeLeft }}</span>
        </div>
      </div>
    </a>
  `,
})
export class OfferCardComponent {
  private offers = inject(OfferService);

  readonly offer = input.required<Offer>();

  protected readonly category = computed(() => CATEGORIES[this.offer().category]);
  protected readonly donorName = computed(() => this.offers.donorName(this.offer()));
}
