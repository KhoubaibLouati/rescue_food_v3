import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container-page flex min-h-[70vh] items-center justify-center py-12">
      <div class="card w-full max-w-md p-8">
        <h1 class="text-2xl font-bold text-slate-900">Choisir un nouveau mot de passe</h1>
        <p class="mt-2 text-sm text-slate-600">Entrez un nouveau mot de passe d’au moins 8 caractères.</p>
        @if (complete()) {
          <p class="mt-5 rounded-lg bg-brand-50 p-3 text-sm text-brand-800" role="status">
            Mot de passe modifié. Vous pouvez maintenant vous connecter.
          </p>
          <a routerLink="/login" class="btn btn-primary mt-4 w-full">Continuer</a>
        } @else {
          <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 space-y-4">
            <div>
              <label class="label" for="new-password">Nouveau mot de passe</label>
              <input id="new-password" class="input" type="password" formControlName="password" autocomplete="new-password" />
            </div>
            <div>
              <label class="label" for="confirm-password">Confirmer le mot de passe</label>
              <input id="confirm-password" class="input" type="password" formControlName="confirmation" autocomplete="new-password" />
            </div>
            @if (error()) {
              <p class="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{{ error() }}</p>
            }
            <button type="submit" class="btn btn-primary w-full" [disabled]="saving()">
              {{ saving() ? 'Enregistrement…' : 'Enregistrer le mot de passe' }}
            </button>
          </form>
        }
        <p class="mt-6 text-center text-sm text-slate-500">
          <a routerLink="/login" class="font-semibold text-brand-700 hover:underline">Retour à la connexion</a>
        </p>
      </div>
    </div>
  `,
})
export class ResetPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly complete = signal(false);
  protected readonly error = signal('');
  protected readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmation: ['', Validators.required],
  });

  protected async submit(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (this.form.controls.password.value !== this.form.controls.confirmation.value) {
      this.error.set('Les deux mots de passe ne correspondent pas.');
      return;
    }

    this.saving.set(true);
    try {
      await this.auth.ready;
      const result = await this.auth.updatePassword(this.form.controls.password.value);
      if (!result.ok) {
        this.error.set(result.error ?? 'Impossible de modifier le mot de passe. Le lien a peut-être expiré.');
        return;
      }
      this.complete.set(true);
      await this.auth.logout();
    } finally {
      this.saving.set(false);
    }
  }
}
