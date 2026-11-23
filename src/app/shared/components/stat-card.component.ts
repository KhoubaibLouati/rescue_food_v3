import { Component, input } from '@angular/core';

/** A big number with a label ("12 offres actives"). */
@Component({
  selector: 'app-stat-card',
  template: `
    <div class="card flex items-center gap-4 p-5">
      <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-2xl">{{ emoji() }}</div>
      <div>
        <p class="font-display text-2xl font-bold text-slate-900">{{ value() }}</p>
        <p class="text-sm text-slate-500">{{ label() }}</p>
      </div>
    </div>
  `,
})
export class StatCardComponent {
  readonly emoji = input.required<string>();
  readonly value = input.required<number | string>();
  readonly label = input.required<string>();
}
