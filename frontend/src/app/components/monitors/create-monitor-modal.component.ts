import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '../../services/toast.service';
import { extractErrorMessage } from '../../utils/error.util';
import { AppIconComponent } from '../common/app-icon.component';

interface CustomHeader {
  key: string;
  value: string;
}

@Component({
  selector: 'app-create-monitor-modal',
  standalone: true,
  imports: [FormsModule, AppIconComponent],
  template: `
    @if (isOpen) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
        <div class="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
          <!-- Header -->
          <div class="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <app-icon name="globe" iconClass="w-5 h-5 text-sky-400" />
              <h2 class="text-lg font-bold text-slate-100">Create New Monitor</h2>
            </div>
            <button
              type="button"
              (click)="closed.emit()"
              class="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            >
              <app-icon name="x" iconClass="w-5 h-5" />
            </button>
          </div>

          <!-- Form Body -->
          <form (ngSubmit)="handleSubmit()" class="p-6 space-y-4 overflow-y-auto flex-1">
            @if (error()) {
              <div class="p-3 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-lg">
                {{ error() }}
              </div>
            }

            <!-- Name & URL -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div class="md:col-span-1">
                <label class="block text-xs font-medium text-slate-300 mb-1">Friendly Name</label>
                <input
                  type="text"
                  required
                  name="name"
                  placeholder="e.g. Production API"
                  [(ngModel)]="name"
                  class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div class="md:col-span-2">
                <label class="block text-xs font-medium text-slate-300 mb-1">Target URL</label>
                <input
                  type="url"
                  required
                  name="url"
                  placeholder="https://api.yourdomain.com/health"
                  [(ngModel)]="url"
                  class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <!-- Method & Expected Status -->
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">HTTP Method</label>
                <select
                  name="method"
                  [(ngModel)]="method"
                  class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                  <option value="HEAD">HEAD</option>
                  <option value="DELETE">DELETE</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">Expected Code</label>
                <input
                  type="number"
                  name="expectedStatusCode"
                  [(ngModel)]="expectedStatusCode"
                  class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">Interval</label>
                <select
                  name="intervalSeconds"
                  [(ngModel)]="intervalSeconds"
                  class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500"
                >
                  <option [ngValue]="30">Every 30 seconds</option>
                  <option [ngValue]="60">Every 1 minute</option>
                  <option [ngValue]="300">Every 5 minutes</option>
                  <option [ngValue]="600">Every 10 minutes</option>
                </select>
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">Timeout</label>
                <select
                  name="timeoutMs"
                  [(ngModel)]="timeoutMs"
                  class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500"
                >
                  <option [ngValue]="3000">3 seconds</option>
                  <option [ngValue]="5000">5 seconds</option>
                  <option [ngValue]="10000">10 seconds</option>
                  <option [ngValue]="30000">30 seconds</option>
                </select>
              </div>
            </div>

            <!-- Keyword validation -->
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">
                Body Keyword Assertion (Optional)
              </label>
              <input
                type="text"
                name="keyword"
                placeholder="e.g. status: ok or pong"
                [(ngModel)]="keyword"
                class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
              <p class="text-[11px] text-slate-400 mt-1">
                If provided, monitor will be declared DOWN if this string is absent from response body.
              </p>
            </div>

            <!-- SSL Check Checkbox -->
            <div class="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="sslCheck"
                name="sslCheckEnabled"
                [(ngModel)]="sslCheckEnabled"
                class="rounded bg-slate-950 border-slate-800 text-sky-500 focus:ring-0"
              />
              <label for="sslCheck" class="text-xs text-slate-300 cursor-pointer">
                Monitor SSL/TLS Certificate expiration dates & validity
              </label>
            </div>

            <!-- Custom Headers -->
            <div class="pt-2 border-t border-slate-800">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-medium text-slate-300">Custom Request Headers</span>
                <button
                  type="button"
                  (click)="handleAddHeader()"
                  class="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1"
                >
                  <app-icon name="plus" iconClass="w-3.5 h-3.5" />
                  Add Header
                </button>
              </div>

              @for (header of customHeaders; track $index) {
                <div class="flex items-center gap-2 mb-2">
                  <input
                    type="text"
                    placeholder="Header Name (e.g. Authorization)"
                    [(ngModel)]="header.key"
                    [name]="'headerKey' + $index"
                    class="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                  <input
                    type="text"
                    placeholder="Value"
                    [(ngModel)]="header.value"
                    [name]="'headerVal' + $index"
                    class="flex-1 px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    (click)="handleRemoveHeader($index)"
                    class="p-1.5 text-slate-400 hover:text-rose-400"
                  >
                    <app-icon name="trash-2" iconClass="w-4 h-4" />
                  </button>
                </div>
              }
            </div>

            <!-- Body Payload (if POST/PUT/PATCH) -->
            @if (['POST', 'PUT', 'PATCH'].includes(method)) {
              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">
                  Request Body (JSON / text)
                </label>
                <textarea
                  rows="3"
                  name="body"
                  placeholder='{"ping": "pong"}'
                  [(ngModel)]="body"
                  class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                ></textarea>
              </div>
            }

            <!-- Submit Buttons -->
            <div class="pt-4 border-t border-slate-800 flex justify-end gap-3">
              <button
                type="button"
                (click)="closed.emit()"
                class="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                [disabled]="isSubmitting()"
                class="px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-white font-medium text-sm transition-colors shadow-lg shadow-sky-500/20 disabled:opacity-50"
              >
                {{ isSubmitting() ? 'Configuring Monitor...' : 'Create Monitor' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class CreateMonitorModalComponent {
  private http = inject(HttpClient);
  private toast = inject(ToastService);

  @Input() isOpen = false;
  @Output() closed = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  name = '';
  url = '';
  method = 'GET';
  intervalSeconds = 60;
  timeoutMs = 10000;
  expectedStatusCode = 200;
  keyword = '';
  sslCheckEnabled = true;
  body = '';
  customHeaders: CustomHeader[] = [];

  readonly isSubmitting = signal(false);
  readonly error = signal<string | null>(null);

  handleAddHeader(): void {
    this.customHeaders.push({ key: '', value: '' });
  }

  handleRemoveHeader(index: number): void {
    this.customHeaders.splice(index, 1);
  }

  async handleSubmit(): Promise<void> {
    this.isSubmitting.set(true);
    this.error.set(null);

    const headersObj: Record<string, string> = {};
    for (const h of this.customHeaders) {
      if (h.key.trim()) {
        headersObj[h.key.trim()] = h.value;
      }
    }

    try {
      await firstValueFrom(
        this.http.post('/api/monitors', {
          name: this.name,
          url: this.url,
          method: this.method,
          intervalSeconds: this.intervalSeconds,
          timeoutMs: this.timeoutMs,
          expectedStatusCode: this.expectedStatusCode,
          keyword: this.keyword.trim() || undefined,
          sslCheckEnabled: this.sslCheckEnabled,
          body: this.body.trim() || undefined,
          headers: Object.keys(headersObj).length > 0 ? headersObj : undefined,
        })
      );

      this.toast.success(`Monitor "${this.name}" created and initial probe triggered!`);
      this.resetForm();
      this.created.emit();
      this.closed.emit();
    } catch (err) {
      const errMsg = extractErrorMessage(err, 'Failed to create monitor');
      this.error.set(errMsg);
      this.toast.error(errMsg);
    } finally {
      this.isSubmitting.set(false);
    }
  }

  private resetForm(): void {
    this.name = '';
    this.url = '';
    this.method = 'GET';
    this.intervalSeconds = 60;
    this.timeoutMs = 10000;
    this.expectedStatusCode = 200;
    this.keyword = '';
    this.sslCheckEnabled = true;
    this.body = '';
    this.customHeaders = [];
  }
}
