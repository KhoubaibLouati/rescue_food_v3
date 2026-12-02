import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OfferCategory } from '../../core/models/offer.model';
import { OfferService } from '../../core/services/offer.service';
import { CATEGORY_LIST } from '../../core/utils/offer.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { OfferCardComponent } from '../../shared/components/offer-card.component';
import { PreferencesService } from '../../core/services/preferences.service';
import { PageBackgroundComponent } from '../../shared/components/page-background.component';

@Component({
  selector: 'app-offers-list',
  imports: [FormsModule, OfferCardComponent, EmptyStateComponent, PageBackgroundComponent],
  templateUrl: './offers-list.component.html',
})
export class OffersListComponent implements OnInit {
  private offers = inject(OfferService);
  protected readonly preferences = inject(PreferencesService);

  // The three filters. "" means "no filter".
  protected readonly search = signal('');
  protected readonly category = signal<OfferCategory | ''>('');
  protected readonly city = signal('');

  protected readonly categories = CATEGORY_LIST;
  protected readonly loadError = signal('');

  async ngOnInit(): Promise<void> {
    try {
      await this.offers.loadPublic();
    } catch (error) {
      this.loadError.set(error instanceof Error ? error.message : 'Impossible de charger les offres.');
    }
  }

  /** Cities that have at least one available offer. */
  protected readonly cities = computed(() =>
    [...new Set(this.offers.publicOffers().map((o) => o.city))].sort(),
  );

  /** The offers left after applying the filters. */
  protected readonly filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.offers.publicOffers().filter((o) => {
      const matchesText =
        !text ||
        o.title.toLowerCase().includes(text) ||
        o.description.toLowerCase().includes(text) ||
        this.offers.donorName(o).toLowerCase().includes(text);
      const matchesCategory = !this.category() || o.category === this.category();
      const matchesCity = !this.city() || o.city === this.city();
      return matchesText && matchesCategory && matchesCity;
    });
  });

  protected readonly hasFilters = computed(() => !!(this.search() || this.category() || this.city()));

  protected clearFilters(): void {
    this.search.set('');
    this.category.set('');
    this.city.set('');
  }
}
