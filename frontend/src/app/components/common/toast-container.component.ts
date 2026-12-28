import { Component, inject } from '@angular/core';
import { ToastService } from '../../services/toast.service';
import { AppIconComponent } from './app-icon.component';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <div class="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none max-w-sm w-full items-end">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          class="pointer-events-auto flex items-center gap-2.5 bg-slate-900 text-slate-100 border border-slate-700 text-[13px] rounded-xl px-4 py-3 shadow-2xl"
        >
          @if (toast.type === 'loading') {
            <app-icon name="refresh-cw" iconClass="w-4 h-4 text-sky-400 animate-spin shrink-0" />
          } @else if (toast.type === 'success') {
            <app-icon name="check-circle-2" iconClass="w-4 h-4 text-sky-400 shrink-0" />
          } @else {
            <app-icon name="alert-circle" iconClass="w-4 h-4 text-rose-500 shrink-0" />
          }
          <span class="leading-snug">{{ toast.message }}</span>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected toastService = inject(ToastService);
}
