import { Component, EventEmitter, Input, Output } from '@angular/core';
import { AppIconComponent } from './app-icon.component';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    @if (isOpen) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
        (click)="onClose()"
      >
        <div
          class="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 overflow-hidden space-y-4"
          (click)="$event.stopPropagation()"
        >
          <button
            type="button"
            (click)="onClose()"
            [disabled]="isLoading"
            class="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <app-icon name="x" iconClass="w-4 h-4" />
          </button>

          <div class="flex items-start gap-4">
            <div
              class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-lg"
              [class]="
                isDestructive
                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20 shadow-rose-500/10'
                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-amber-500/10'
              "
            >
              <app-icon name="alert-triangle" iconClass="w-5 h-5 animate-pulse" />
            </div>

            <div class="space-y-1">
              <h3 class="text-base font-bold text-slate-100">{{ title }}</h3>
              <p class="text-xs text-slate-400 leading-relaxed">{{ message }}</p>
            </div>
          </div>

          @if (itemName) {
            <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800/80 text-xs font-mono text-slate-300 break-all">
              {{ itemName }}
            </div>
          }

          <div class="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-800/80">
            <button
              type="button"
              (click)="onClose()"
              [disabled]="isLoading"
              class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {{ cancelText }}
            </button>
            <button
              type="button"
              (click)="onConfirm()"
              [disabled]="isLoading"
              class="px-4 py-2 rounded-xl text-white text-xs font-semibold transition-all shadow-lg flex items-center gap-1.5 disabled:opacity-50"
              [class]="
                isDestructive
                  ? 'bg-rose-500 hover:bg-rose-400 shadow-rose-500/25'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/25'
              "
            >
              {{ isLoading ? 'Processing...' : confirmText }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmModalComponent {
  @Input() isOpen = false;
  @Input() title = '';
  @Input() message = '';
  @Input() itemName?: string;
  @Input() confirmText = 'Delete';
  @Input() cancelText = 'Cancel';
  @Input() isDestructive = true;
  @Input() isLoading = false;

  @Output() confirmed = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();

  onConfirm(): void {
    this.confirmed.emit();
  }

  onClose(): void {
    if (!this.isLoading) {
      this.closed.emit();
    }
  }
}
