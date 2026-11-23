import { Component, input } from '@angular/core';

/** Friendly message when a list is empty. Buttons can be placed inside the tag. */
@Component({
  selector: 'app-empty-state',
  template: `
    <div class="card flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div class="text-5xl">{{ emoji() }}</div>
      <h3 class="font-display text-lg font-semibold text-slate-900">{{ title() }}</h3>
      <p class="max-w-md text-sm text-slate-500">{{ text() }}</p>
      <div class="mt-3"><ng-content /></div>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly emoji = input('🍃');
  readonly title = input.required<string>();
  readonly text = input('');
}
