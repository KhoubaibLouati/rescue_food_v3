import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { DEMO_ACCOUNTS } from '../../core/data/demo-accounts';
import { DemoAccountInput } from '../../core/services/demo-account.service';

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
  protected readonly demoAccounts = DEMO_ACCOUNTS;
  protected readonly demoLoginInProgress = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    const result = await this.auth.login(email, password);
    if (!result.ok) {
      this.error.set(result.error ?? 'Connexion impossible.');
      return;
    }
    this.toast.success('Bienvenue !');
    // Go back to the page the visitor wanted, or to his own space.
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    this.router.navigateByUrl(returnUrl ?? this.auth.homeRoute(this.auth.role()));
  }

  protected async loginAsDemo(account: DemoAccountInput): Promise<void> {
    this.error.set('');
    this.demoLoginInProgress.set(true);
    try {
      const result = await this.auth.login(account.email, account.password);
      if (!result.ok) {
        this.error.set(
          `Connexion démo impossible. Si les comptes n’ont pas encore été créés, connectez-vous avec votre admin puis allez dans Administration → Utilisateurs et cliquez sur « Créer les 3 comptes ». ${result.error ?? ''}`,
        );
        return;
      }
      this.toast.success(`Connecté comme ${account.name}.`);
      await this.router.navigateByUrl(this.auth.homeRoute(this.auth.role()));
    } finally {
      this.demoLoginInProgress.set(false);
    }
  }
}
