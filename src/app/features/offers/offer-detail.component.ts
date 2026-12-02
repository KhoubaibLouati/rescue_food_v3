import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { OfferService } from '../../core/services/offer.service';
import { ReservationService } from '../../core/services/reservation.service';
import { ToastService } from '../../core/services/toast.service';
import { CATEGORIES, offerState } from '../../core/utils/offer.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { OfferImageComponent } from '../../shared/components/offer-image.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { TimeLeftPipe } from '../../shared/pipes/time-left.pipe';

@Component({
  selector: 'app-offer-detail',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    OfferImageComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
    TimeLeftPipe,
  ],
  templateUrl: './offer-detail.component.html',
})
export class OfferDetailComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private auth = inject(AuthService);
  private offers = inject(OfferService);
  private reservations = inject(ReservationService);
  private toast = inject(ToastService);

  /** Comes from the address /offers/:id */
  readonly id = input.required<string>();

  protected readonly user = this.auth.currentUser;
  protected readonly error = signal('');
  protected readonly loadError = signal('');
  protected readonly loading = signal(true);

  protected readonly offer = computed(() => this.offers.getById(this.id()));
  protected readonly state = computed(() => {
    const offer = this.offer();
    return offer ? offerState(offer) : 'hidden';
  });
  protected readonly category = computed(() => CATEGORIES[this.offer()?.category ?? 'other']);
  protected readonly donorName = computed(() => {
    const offer = this.offer();
    return offer ? this.offers.donorName(offer) : '';
  });
  /** A hidden offer (moderation) is shown as "not found" to everybody except the admin. */
  protected readonly visibleOffer = computed(() => {
    const offer = this.offer();
    if (!offer) return undefined;
    return offer.status === 'hidden' && this.auth.role() !== 'admin' ? undefined : offer;
  });

  protected readonly form = this.fb.nonNullable.group({
    quantity: [1, [Validators.required, Validators.min(1)]],
    message: [''],
  });

  async ngOnInit(): Promise<void> {
    try {
      await this.offers.loadById(this.id());
    } catch (error) {
      this.loadError.set(error instanceof Error ? error.message : 'Impossible de charger cette offre.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async submit(): Promise<void> {
    const offer = this.offer();
    const user = this.user();
    if (!offer || !user) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { quantity, message } = this.form.getRawValue();
    if (quantity > offer.availableQuantity) {
      this.error.set(`Il ne reste que ${offer.availableQuantity} portions.`);
      return;
    }
    // The same rule will exist in the database (see README): never trust the screen alone.
    const result = await this.reservations.reserve(offer.id, user, Number(quantity), message);
    if (!result.ok) {
      this.error.set(result.error ?? 'Réservation impossible.');
      return;
    }
    this.toast.success('Demande envoyée ! Le donateur va la confirmer.');
    this.router.navigateByUrl('/association');
  }
}
