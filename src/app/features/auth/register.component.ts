import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SignUpRole } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
})
export class RegisterComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  /** Comes from the address /register?role=donor (see "withComponentInputBinding"). */
  readonly role = input<string>();

  protected readonly error = signal('');

  /** Only two choices: an admin can never register himself. */
  protected readonly roles: { value: SignUpRole; emoji: string; title: string; text: string }[] = [
    { value: 'donor', emoji: '🏪', title: 'Donateur', text: 'Boulangerie, restaurant, commerce...' },
    { value: 'association', emoji: '❤️', title: 'Association', text: 'Aide alimentaire, solidarité...' },
  ];

  protected readonly form = this.fb.nonNullable.group({
    role: ['donor' as SignUpRole, Validators.required],
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    phone: ['', [Validators.required, Validators.pattern(/^[+0-9 ]{8,15}$/)]],
    city: ['', Validators.required],
    address: ['', Validators.required],
    businessType: ['', Validators.required],
  });

  ngOnInit(): void {
    const wanted = this.role();
    if (wanted === 'donor' || wanted === 'association') {
      this.form.controls.role.setValue(wanted);
    }
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const result = await this.auth.register(this.form.getRawValue());
    if (!result.ok) {
      this.error.set(result.error ?? 'Inscription impossible.');
      return;
    }
    if (!this.auth.currentUser()) {
      this.toast.success('Compte créé. Vérifiez votre email avant de vous connecter.');
      this.router.navigateByUrl('/login');
      return;
    }
    this.toast.success('Compte créé, bienvenue sur Food Rescue !');
    this.router.navigateByUrl(this.auth.homeRoute(this.auth.role()));
  }

  /** True when a field was touched and is invalid (to show its error message). */
  protected showError(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.touched && control.invalid;
  }
}
