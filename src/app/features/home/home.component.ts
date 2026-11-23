import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { OfferService } from '../../core/services/offer.service';
import { StatsService } from '../../core/services/stats.service';
import { OfferCardComponent } from '../../shared/components/offer-card.component';
import { StatCardComponent } from '../../shared/components/stat-card.component';

@Component({
  selector: 'app-home',
  imports: [RouterLink, OfferCardComponent, StatCardComponent],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  private auth = inject(AuthService);
  private offers = inject(OfferService);

  protected readonly stats = inject(StatsService).stats;
  protected readonly isLoggedIn = this.auth.isLoggedIn;
  protected readonly spaceLink = computed(() => this.auth.homeRoute(this.auth.role()));
  /** The three offers that expire first. */
  protected readonly featured = computed(() => this.offers.publicOffers().slice(0, 3));

  protected readonly steps = [
    { emoji: '📝', title: 'Le donateur publie', text: 'Un commerçant décrit ses surplus : quantité, heure limite, lieu de retrait.' },
    { emoji: '🔎', title: 'L’association choisit', text: 'Les associations parcourent les offres et réservent la quantité dont elles ont besoin.' },
    { emoji: '✅', title: 'Le donateur confirme', text: 'Il accepte la demande. Les coordonnées sont alors partagées entre les deux.' },
    { emoji: '🤝', title: 'Retrait et partage', text: 'L’association vient récupérer les produits : zéro gaspillage, des repas en plus.' },
  ];
}
