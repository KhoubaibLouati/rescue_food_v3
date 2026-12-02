import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ROLE_LABELS } from '../../core/utils/user.utils';
import { AppLanguage, PreferencesService } from '../../core/services/preferences.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected readonly preferences = inject(PreferencesService);

  protected readonly user = this.auth.currentUser;
  protected readonly spaceLink = computed(() => this.auth.homeRoute(this.auth.role()));
  protected readonly spaceLabel = computed(() => {
    const role = this.auth.role();
    return role ? `Espace ${ROLE_LABELS[role].toLowerCase()}` : '';
  });
  protected readonly menuOpen = signal(false);

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected setLanguage(language: AppLanguage): void {
    this.preferences.setLanguage(language);
  }

  protected toggleTheme(): void {
    this.preferences.toggleTheme();
  }

  protected async logout(): Promise<void> {
    const result = await this.auth.logout();
    if (!result.ok) {
      this.toast.error(result.error ?? 'Déconnexion impossible.');
      return;
    }
    this.closeMenu();
    this.toast.success('Vous êtes déconnecté.');
    this.router.navigateByUrl('/');
  }
}
