import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ROLE_LABELS } from '../../core/utils/user.utils';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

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

  protected logout(): void {
    this.auth.logout();
    this.closeMenu();
    this.toast.success('Vous êtes déconnecté.');
    this.router.navigateByUrl('/');
  }
}
