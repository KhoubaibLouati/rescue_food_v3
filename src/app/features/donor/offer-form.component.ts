import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { OfferCategory, OfferFormData } from '../../core/models/offer.model';
import { AuthService } from '../../core/services/auth.service';
import { OfferService } from '../../core/services/offer.service';
import { ToastService } from '../../core/services/toast.service';
import { fromDatetimeLocal, toDatetimeLocal } from '../../core/utils/date.utils';
import { CATEGORY_LIST } from '../../core/utils/offer.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { OfferImageComponent } from '../../shared/components/offer-image.component';

/** The deadline must be in the future. */
function futureDate(control: AbstractControl): ValidationErrors | null {
  if (!control.value) return null;
  return new Date(control.value).getTime() > Date.now() ? null : { past: true };
}

/** The Google Maps link is optional, but if there is one it must be a web link. */
function webLink(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  return !value || /^https?:\/\//i.test(value) ? null : { link: true };
}

/** One form for two jobs: publish a new offer (/donor/offers/new) or edit one (/donor/offers/:id/edit). */
@Component({
  selector: 'app-offer-form',
  imports: [ReactiveFormsModule, RouterLink, OfferImageComponent, EmptyStateComponent],
  templateUrl: './offer-form.component.html',
})
export class OfferFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private auth = inject(AuthService);
  private offers = inject(OfferService);
  private toast = inject(ToastService);

  /** Present only when editing (route param :id). */
  readonly id = input<string>();

  protected readonly categories = CATEGORY_LIST;
  protected readonly error = signal('');
  protected readonly loadError = signal('');
  protected readonly loading = signal(false);
  protected readonly notFound = signal(false);
  protected readonly isEdit = computed(() => !!this.id());

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    description: ['', [Validators.required, Validators.minLength(10)]],
    category: ['bakery' as OfferCategory, Validators.required],
    imageUrl: ['', webLink],
    totalQuantity: [10, [Validators.required, Validators.min(1), Validators.max(1000)]],
    pickupDeadline: ['', [Validators.required, futureDate]],
    mapsUrl: ['', webLink],
    city: [this.auth.currentUser()?.city ?? '', Validators.required],
  });

  async ngOnInit(): Promise<void> {
    const id = this.id();
    if (!id) return;
    this.loading.set(true);
    try {
      const offer = await this.offers.loadById(id);
      if (!offer || offer.donorId !== this.auth.currentUser()?.id) {
        this.notFound.set(true);
        return;
      }
      this.form.patchValue({ ...offer, pickupDeadline: toDatetimeLocal(offer.pickupDeadline) });
    } catch (error) {
      this.loadError.set(error instanceof Error ? error.message : 'Impossible de charger cette offre.');
    } finally {
      this.loading.set(false);
    }
  }

  protected showError(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.touched && control.invalid;
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const donor = this.auth.currentUser();
    if (!donor) return;

    const value = this.form.getRawValue();
    const data: OfferFormData = {
      ...value,
      totalQuantity: Number(value.totalQuantity),
      pickupDeadline: fromDatetimeLocal(value.pickupDeadline),
      imageUrl: value.imageUrl.trim(),
      mapsUrl: value.mapsUrl.trim(),
    };

    const id = this.id();
    const result = id
      ? await this.offers.update(id, donor.id, data)
      : await this.offers.create(donor.id, data);
    if (!result.ok) {
      this.error.set(result.error ?? 'Enregistrement impossible.');
      return;
    }
    this.toast.success(id ? 'Offre modifiée.' : 'Offre publiée !');
    this.router.navigateByUrl('/donor');
  }
}
