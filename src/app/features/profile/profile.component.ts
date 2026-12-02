import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ROLE_LABELS } from '../../core/utils/user.utils';
import { PageBackgroundComponent } from '../../shared/components/page-background.component';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule,PageBackgroundComponent ],
  templateUrl: './profile.component.html',
})
export class ProfileComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  protected readonly user = this.auth.currentUser;
  protected readonly roleLabels = ROLE_LABELS;

  protected readonly form = this.fb.nonNullable.group({
    name: [this.user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
    phone: [this.user()?.phone ?? '', [Validators.required, Validators.pattern(/^[+0-9 ]{8,15}$/)]],
    businessType: [this.user()?.businessType ?? '', Validators.required],
    city: [this.user()?.city ?? '', Validators.required],
    address: [this.user()?.address ?? '', Validators.required],
  });

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const result = await this.auth.updateProfile(this.form.getRawValue());
    if (result.ok) this.toast.success('Profil mis à jour.');
    else this.toast.error(result.error ?? 'Modification impossible.');
  }
}
