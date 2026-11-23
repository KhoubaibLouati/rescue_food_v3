import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <div class="container-page py-16">
      <app-empty-state emoji="🧭" title="Page introuvable" text="Cette adresse n’existe pas ou a été déplacée.">
        <a routerLink="/" class="btn btn-primary">Retour à l’accueil</a>
      </app-empty-state>
    </div>
  `,
})
export class NotFoundComponent {}
