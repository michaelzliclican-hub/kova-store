import { Component, inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="fixed bottom-5 left-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg text-sm border transition-all text-white"
          [class]="toast.type === 'error' ? 'bg-red-600 border-red-700' : 'bg-stone-900 border-stone-800'"
        >
          <span class="text-white font-medium">{{ toast.text }}</span>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            class="text-stone-300 hover:text-white text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
