import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiResponse, Monitor } from '../../models/pulsewatch.models';
import { ToastService } from '../../services/toast.service';
import { extractErrorMessage } from '../../utils/error.util';
import { AppIconComponent } from '../common/app-icon.component';
import { ConfirmModalComponent } from '../common/confirm-modal.component';
import { SegmentedHeartbeatBarComponent } from './segmented-heartbeat-bar.component';

@Component({
  selector: 'app-monitor-card',
  standalone: true,
  imports: [RouterLink, AppIconComponent, ConfirmModalComponent, SegmentedHeartbeatBarComponent],
  template: `
    <div class="group relative rounded-xl border border-slate-800 bg-slate-900/60 p-5 hover:border-slate-700 hover:bg-slate-900/90 transition-all shadow-sm">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <!-- Left: Status & Identity -->
        <div class="flex items-start gap-3.5 min-w-0">
          <div class="mt-1">
            @if (isPaused) {
              <span class="flex h-3 w-3 rounded-full bg-slate-500" title="Paused"></span>
            } @else if (isUp) {
              <span class="relative flex h-3 w-3">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
              </span>
            } @else {
              <span class="relative flex h-3 w-3">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
              </span>
            }
          </div>

          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <a
                [routerLink]="['/monitors', monitor._id]"
                class="font-semibold text-slate-100 hover:text-sky-400 transition-colors text-base truncate"
              >
                {{ monitor.name }}
              </a>
              <span class="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                {{ monitor.method }}
              </span>
              @if (monitor.sslCheckEnabled && monitor.certExpiryDays !== undefined) {
                <span
                  class="text-[11px] px-2 py-0.5 rounded flex items-center gap-1 border"
                  [class]="
                    monitor.certExpiryDays < 15
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  "
                  [title]="'SSL Certificate expires in ' + monitor.certExpiryDays + ' days'"
                >
                  <app-icon name="shield-check" iconClass="w-3 h-3" />
                  {{ monitor.certExpiryDays }}d SSL
                </span>
              }
            </div>

            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-1">
              <a
                [href]="monitor.url"
                target="_blank"
                rel="noreferrer"
                class="hover:text-sky-400 flex items-center gap-1 truncate max-w-full sm:max-w-xs"
              >
                <span class="truncate">{{ monitor.url }}</span>
                <app-icon name="external-link" iconClass="w-3 h-3 opacity-60 shrink-0" />
              </a>
              <span class="hidden sm:inline">•</span>
              <span class="flex items-center gap-1 shrink-0">
                <app-icon name="clock" iconClass="w-3 h-3 text-slate-500" />
                every {{ monitor.intervalSeconds }}s
              </span>
            </div>
          </div>
        </div>

        <!-- Center / Stats: Uptime & Latency -->
        <div class="flex items-center gap-6">
          <div class="text-right">
            <div class="text-xs text-slate-400">24h Uptime</div>
            <div
              class="text-sm font-semibold"
              [class]="
                (monitor.uptime24h ?? 100) >= 99
                  ? 'text-emerald-400'
                  : (monitor.uptime24h ?? 100) >= 95
                    ? 'text-amber-400'
                    : 'text-rose-400'
              "
            >
              {{ monitor.uptime24h !== undefined ? monitor.uptime24h + '%' : '100%' }}
            </div>
          </div>

          <div class="text-right">
            <div class="text-xs text-slate-400">Response Time</div>
            <div class="text-sm font-semibold text-slate-200">
              {{ monitor.lastResponseTimeMs ? monitor.lastResponseTimeMs + 'ms' : '—' }}
            </div>
          </div>

          <!-- Action buttons -->
          <div class="flex items-center gap-1 pl-2 border-l border-slate-800">
            <button
              type="button"
              (click)="handleCheckNow($event)"
              [disabled]="isChecking()"
              title="Trigger check now"
              class="p-2 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <app-icon
                name="refresh-cw"
                [iconClass]="isChecking() ? 'w-4 h-4 animate-spin text-sky-400' : 'w-4 h-4'"
              />
            </button>

            <button
              type="button"
              (click)="handleToggle($event)"
              [disabled]="isToggling()"
              [title]="monitor.isActive ? 'Pause monitoring' : 'Resume monitoring'"
              class="p-2 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              @if (monitor.isActive) {
                <app-icon name="pause" iconClass="w-4 h-4" />
              } @else {
                <app-icon name="play" iconClass="w-4 h-4 text-emerald-400" />
              }
            </button>

            <button
              type="button"
              (click)="openDeleteModal($event)"
              [disabled]="isDeleting()"
              title="Delete monitor"
              class="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              <app-icon name="trash-2" iconClass="w-4 h-4" />
            </button>

            <a
              [routerLink]="['/monitors', monitor._id]"
              class="p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
            >
              <app-icon name="chevron-right" iconClass="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>

      <!-- Segmented Heartbeats preview line -->
      <div class="mt-4 pt-3 border-t border-slate-800/60">
        <div class="flex items-center justify-between text-[11px] text-slate-400 mb-1">
          <span>Recent Activity</span>
          <span>{{ monitor.currentStatus }}</span>
        </div>
        <app-segmented-heartbeat-bar [barsCount]="36" />
      </div>
    </div>

    <app-confirm-modal
      [isOpen]="showDeleteModal()"
      title="Delete Monitor?"
      message="Are you sure you want to delete this endpoint? All historical heartbeats, uptime telemetry, and incident history will be permanently wiped."
      [itemName]="monitor.name + ' (' + monitor.url + ')'"
      confirmText="Yes, Delete Monitor"
      [isLoading]="isDeleting()"
      (confirmed)="handleConfirmDelete()"
      (closed)="showDeleteModal.set(false)"
    />
  `,
})
export class MonitorCardComponent {
  private http = inject(HttpClient);
  private toast = inject(ToastService);

  @Input({ required: true }) monitor!: Monitor;
  @Output() refreshed = new EventEmitter<void>();

  readonly isChecking = signal(false);
  readonly isToggling = signal(false);
  readonly isDeleting = signal(false);
  readonly showDeleteModal = signal(false);

  get isUp(): boolean {
    return this.monitor.currentStatus === 'UP';
  }

  get isPaused(): boolean {
    return !this.monitor.isActive || this.monitor.currentStatus === 'PAUSED';
  }

  async handleCheckNow(e: Event): Promise<void> {
    e.preventDefault();
    e.stopPropagation();
    this.isChecking.set(true);
    const toastId = this.toast.loading(`Probing ${this.monitor.name}...`);
    try {
      const res = await firstValueFrom(
        this.http.post<
          ApiResponse<{
            probeResult: { isReachable: boolean; statusCode: number; responseTimeMs: number; errorMessage?: string };
          }>
        >(`/api/monitors/${this.monitor._id}/check-now`, {})
      );
      const probe = res.data.probeResult;
      if (probe.isReachable) {
        this.toast.success(`Success! Status: ${probe.statusCode} (${probe.responseTimeMs}ms)`, {
          id: toastId,
        });
      } else {
        this.toast.error(`Probe failed: ${probe.errorMessage || 'HTTP error'}`, { id: toastId });
      }
      this.refreshed.emit();
    } catch (err) {
      this.toast.error(extractErrorMessage(err), { id: toastId });
    } finally {
      this.isChecking.set(false);
    }
  }

  async handleToggle(e: Event): Promise<void> {
    e.preventDefault();
    e.stopPropagation();
    this.isToggling.set(true);
    try {
      await firstValueFrom(this.http.patch(`/api/monitors/${this.monitor._id}/toggle`, {}));
      this.toast.success(
        this.monitor.isActive ? `Paused ${this.monitor.name}` : `Resumed ${this.monitor.name}`
      );
      this.refreshed.emit();
    } catch (err) {
      this.toast.error(`Toggle failed: ${extractErrorMessage(err)}`);
    } finally {
      this.isToggling.set(false);
    }
  }

  openDeleteModal(e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    this.showDeleteModal.set(true);
  }

  async handleConfirmDelete(): Promise<void> {
    this.isDeleting.set(true);
    const toastId = this.toast.loading(`Deleting ${this.monitor.name}...`);
    try {
      await firstValueFrom(this.http.delete(`/api/monitors/${this.monitor._id}`));
      this.toast.success('Monitor deleted successfully', { id: toastId });
      this.showDeleteModal.set(false);
      this.refreshed.emit();
    } catch (err) {
      this.toast.error(`Delete failed: ${extractErrorMessage(err)}`, { id: toastId });
    } finally {
      this.isDeleting.set(false);
    }
  }
}
