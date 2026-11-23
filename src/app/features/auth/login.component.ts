import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  protected readonly error = signal('');

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  /** Accounts of the fake data, to try the site quickly. Remove them when the real backend arrives. */
  protected readonly demoAccounts = [
    { label: '🏪 Donateur', email: 'fournil@demo.tn', password: 'demo123' },
    { label: '❤️ Association', email: 'sourire@demo.tn', password: 'demo123' },
    { label: '🛡️ Admin', email: 'admin@rescuefood.tn', password: 'admin123' },
  ];

  protected fillDemo(account: { email: string; password: string }): void {
    this.form.setValue({ email: account.email, password: account.password });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    const result = this.auth.login(email, password);
    if (!result.ok) {
      this.error.set(result.error ?? 'Connexion impossible.');
      return;
    }
    this.toast.success('Bienvenue !');
    // Go back to the page the visitor wanted, or to his own space.
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    this.router.navigateByUrl(returnUrl ?? this.auth.homeRoute(this.auth.role()));
  }
}
