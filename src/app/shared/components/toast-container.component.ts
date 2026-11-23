import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  template: `
    <div class="fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
      @for (toast of toasts.toasts(); track toast.id) {
        <div
          role="status"
          class="flex items-start justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg"
          [class.bg-brand-600]="toast.type === 'success'"
          [class.bg-red-600]="toast.type === 'error'"
        >
          <span>{{ toast.message }}</span>
          <button type="button" aria-label="Fermer" (click)="toasts.dismiss(toast.id)">✕</button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly toasts = inject(ToastService);
}
