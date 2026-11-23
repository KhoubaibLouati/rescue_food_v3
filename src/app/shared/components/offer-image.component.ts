import { Component, computed, input, signal } from '@angular/core';
import { OfferCategory } from '../../core/models/offer.model';
import { CATEGORIES } from '../../core/utils/offer.utils';

/** Shows the offer photo. If the link is empty or broken, shows a colorful emoji instead. */
@Component({
  selector: 'app-offer-image',
  template: `
    <div class="relative h-full w-full overflow-hidden bg-gradient-to-br from-brand-100 to-sun-100">
      <div class="absolute inset-0 flex items-center justify-center text-6xl">{{ emoji() }}</div>
      @if (imageUrl() && !failed()) {
        <img
          [src]="imageUrl()"
          [alt]="alt()"
          loading="lazy"
          class="absolute inset-0 h-full w-full object-cover"
          (error)="failed.set(true)"
        />
      }
    </div>
  `,
})
export class OfferImageComponent {
  readonly imageUrl = input('');
  readonly category = input<OfferCategory>('other');
  readonly alt = input('');

  protected readonly failed = signal(false);
  protected readonly emoji = computed(() => CATEGORIES[this.category()].emoji);
}
