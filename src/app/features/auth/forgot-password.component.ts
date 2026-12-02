import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="container-page flex min-h-[70vh] items-center justify-center py-12">
      <div class="card w-full max-w-md p-8">
        <h1 class="text-2xl font-bold text-slate-900">Mot de passe oublié</h1>
        <p class="mt-2 text-sm text-slate-600">Saisissez l’email de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.</p>
        @if (sent()) {
          <p class="mt-5 rounded-lg bg-brand-50 p-3 text-sm text-brand-800" role="status">
            Si un compte correspond à cette adresse, un lien de réinitialisation a été envoyé. Vérifiez aussi vos courriers indésirables.
          </p>
        } @else {
          <form [formGroup]="form" (ngSubmit)="submit()" class="mt-6 space-y-4">
            <div>
              <label class="label" for="reset-email">Email</label>
              <input id="reset-email" class="input" type="email" formControlName="email" autocomplete="email" />
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <p class="error-text">Entrez une adresse email valide.</p>
              }
            </div>
            @if (error()) {
              <p class="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{{ error() }}</p>
            }
            <button type="submit" class="btn btn-primary w-full" [disabled]="sending()">
              {{ sending() ? 'Envoi…' : 'Envoyer le lien' }}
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
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  protected readonly sent = signal(false);
  protected readonly sending = signal(false);
  protected readonly error = signal('');
  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected async submit(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.sending.set(true);
    try {
      const result = await this.auth.requestPasswordReset(this.form.controls.email.value);
      if (!result.ok) {
        this.error.set(result.error ?? 'Impossible d’envoyer le lien.');
        return;
      }
      this.sent.set(true);
    } finally {
      this.sending.set(false);
    }
  }
}
