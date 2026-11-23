import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { MockDbService } from '../../core/services/mock-db.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="mt-16 border-t border-brand-100 bg-white">
      <div class="container-page flex flex-col items-center justify-between gap-3 py-8 text-sm text-slate-500 md:flex-row">
        <p>🌿 <strong class="text-slate-700">Food Rescue</strong> · Ensemble contre le gaspillage alimentaire</p>
        <div class="flex flex-wrap items-center justify-center gap-4">
          <a routerLink="/offers" class="hover:text-brand-700">Offres</a>
          <a routerLink="/register" class="hover:text-brand-700">Inscription</a>
          <button type="button" class="text-xs underline hover:text-brand-700" (click)="resetDemo()">
            Réinitialiser les données de démo
          </button>
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  private db = inject(MockDbService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  protected resetDemo(): void {
    if (!confirm('Remettre toutes les données de démonstration à zéro ?')) return;
    this.auth.logout();
    this.db.reset();
    this.toast.success('Données de démonstration réinitialisées.');
  }
}
