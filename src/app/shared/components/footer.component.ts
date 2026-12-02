import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PreferencesService } from '../../core/services/preferences.service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer class="mt-16 border-t border-brand-100 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div class="container-page flex flex-col items-center justify-between gap-3 py-8 text-sm text-slate-500 md:flex-row">
        <p>🌿 <strong class="text-slate-700 dark:text-slate-200">Food Rescue</strong> · {{ preferences.language() === 'fr' ? 'Ensemble contre le gaspillage alimentaire' : 'Together against food waste' }}</p>
        <div class="flex flex-wrap items-center justify-center gap-4">
          <a routerLink="/offers" class="hover:text-brand-700">Offres</a>
          <a routerLink="/register" class="hover:text-brand-700">Inscription</a>
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  protected readonly preferences = inject(PreferencesService);
}
