import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'loading';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  readonly toasts = signal<ToastItem[]>([]);
  private timers = new Map<string, ReturnType<typeof setTimeout>>();

  loading(message: string): string {
    return this.show(message, 'loading', { autoDismiss: false });
  }

  success(message: string, options?: { id?: string }): string {
    return this.show(message, 'success', { id: options?.id, autoDismiss: true });
  }

  error(message: string, options?: { id?: string }): string {
    return this.show(message, 'error', { id: options?.id, autoDismiss: true });
  }

  dismiss(id: string): void {
    const existingTimer = this.timers.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      this.timers.delete(id);
    }
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(
    message: string,
    type: ToastType,
    options: { id?: string; autoDismiss: boolean }
  ): string {
    const id = options.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const existingTimer = this.timers.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      this.timers.delete(id);
    }

    this.toasts.update((list) => {
      const idx = list.findIndex((t) => t.id === id);
      if (idx >= 0) {
        const copy = [...list];
        copy[idx] = { id, message, type };
        return copy;
      }
      return [...list, { id, message, type }];
    });

    if (options.autoDismiss) {
      const timer = setTimeout(() => {
        this.dismiss(id);
      }, 3500);
      this.timers.set(id, timer);
    }

    return id;
  }
}
