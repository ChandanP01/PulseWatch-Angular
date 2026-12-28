import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiResponse, Heartbeat, Incident, Monitor } from '../models/pulsewatch.models';
import { ToastService } from '../services/toast.service';
import { extractErrorMessage } from '../utils/error.util';
import { AppIconComponent } from '../components/common/app-icon.component';
import { ConfirmModalComponent } from '../components/common/confirm-modal.component';
import { SegmentedHeartbeatBarComponent } from '../components/monitors/segmented-heartbeat-bar.component';
import { LatencyChartComponent } from '../components/monitors/latency-chart.component';

@Component({
  selector: 'app-monitor-detail-page',
  standalone: true,
  imports: [
    RouterLink,
    AppIconComponent,
    ConfirmModalComponent,
    SegmentedHeartbeatBarComponent,
    LatencyChartComponent,
  ],
  template: `
    @if (isLoading()) {
      <div class="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
        <app-icon name="refresh-cw" iconClass="w-6 h-6 animate-spin text-sky-400" />
        <span class="text-sm">Loading telemetry metrics...</span>
      </div>
    } @else if (!monitor()) {
      <div class="p-12 text-center text-slate-400 space-y-4">
        <p>Monitor not found or has been removed.</p>
        <a routerLink="/" class="text-sky-400 hover:underline text-sm">Return to Dashboard</a>
      </div>
    } @else {
      <div class="space-y-6">
        <!-- Back button & Monitor Header -->
        <div>
          <a
            routerLink="/"
            class="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors mb-3"
          >
            <app-icon name="arrow-left" iconClass="w-3.5 h-3.5" />
            Back to Monitors
          </a>

          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-slate-900/60 border border-slate-800">
            <div class="flex items-start gap-4">
              <div class="mt-1.5">
                @if (monitor()!.currentStatus === 'UP') {
                  <span class="relative flex h-4 w-4">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-4 w-4 bg-emerald-500"></span>
                  </span>
                } @else if (monitor()!.currentStatus === 'DOWN') {
                  <span class="relative flex h-4 w-4">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-4 w-4 bg-rose-500"></span>
                  </span>
                } @else {
                  <span class="flex h-4 w-4 rounded-full bg-slate-500"></span>
                }
              </div>

              <div>
                <div class="flex items-center gap-2.5 flex-wrap">
                  <h1 class="text-xl font-bold text-slate-100">{{ monitor()!.name }}</h1>
                  <span class="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    {{ monitor()!.method }}
                  </span>
                  <span
                    class="text-xs px-2.5 py-0.5 rounded-full font-semibold border"
                    [class]="
                      monitor()!.currentStatus === 'UP'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : monitor()!.currentStatus === 'DOWN'
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                    "
                  >
                    {{ monitor()!.currentStatus }}
                  </span>
                  @if (monitor()!.certExpiryDays !== undefined) {
                    <span class="text-xs px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center gap-1">
                      <app-icon name="shield-check" iconClass="w-3.5 h-3.5" />
                      SSL Valid ({{ monitor()!.certExpiryDays }} days left)
                    </span>
                  }
                </div>

                <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-2">
                  <a
                    [href]="monitor()!.url"
                    target="_blank"
                    rel="noreferrer"
                    class="hover:text-sky-400 flex items-center gap-1 break-all"
                  >
                    {{ monitor()!.url }}
                    <app-icon name="external-link" iconClass="w-3.5 h-3.5 opacity-60 shrink-0" />
                  </a>
                  <span class="hidden sm:inline">•</span>
                  <span class="flex items-center gap-1 shrink-0">
                    <app-icon name="clock" iconClass="w-3.5 h-3.5 text-slate-500" />
                    Check frequency: {{ monitor()!.intervalSeconds }}s
                  </span>
                </div>
              </div>
            </div>

            <!-- Action buttons -->
            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="handleCheckNow()"
                [disabled]="isChecking()"
                class="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors border border-slate-700 disabled:opacity-50"
              >
                <app-icon
                  name="refresh-cw"
                  [iconClass]="isChecking() ? 'w-3.5 h-3.5 animate-spin text-sky-400' : 'w-3.5 h-3.5'"
                />
                Check Now
              </button>

              <button
                type="button"
                (click)="handleToggle()"
                class="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors border border-slate-700"
              >
                @if (monitor()!.isActive) {
                  <app-icon name="pause" iconClass="w-3.5 h-3.5 text-amber-400" />
                  Pause
                } @else {
                  <app-icon name="play" iconClass="w-3.5 h-3.5 text-emerald-400" />
                  Resume
                }
              </button>

              <button
                type="button"
                (click)="showDeleteModal.set(true)"
                class="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-medium transition-colors border border-rose-500/30"
                title="Delete monitor"
              >
                <app-icon name="trash-2" iconClass="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <!-- Uptime Statistics Grid -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <div class="text-xs text-slate-400">24-Hour Uptime</div>
            <div class="text-2xl font-bold text-emerald-400 mt-1">
              {{ monitor()!.uptime24h !== undefined ? monitor()!.uptime24h + '%' : '100%' }}
            </div>
          </div>
          <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <div class="text-xs text-slate-400">7-Day Uptime</div>
            <div class="text-2xl font-bold text-slate-100 mt-1">
              {{ monitor()!.uptime7d !== undefined ? monitor()!.uptime7d + '%' : '100%' }}
            </div>
          </div>
          <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <div class="text-xs text-slate-400">30-Day Uptime</div>
            <div class="text-2xl font-bold text-slate-100 mt-1">
              {{ monitor()!.uptime30d !== undefined ? monitor()!.uptime30d + '%' : '100%' }}
            </div>
          </div>
          <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <div class="text-xs text-slate-400">Avg Latency (24h)</div>
            <div class="text-2xl font-bold text-sky-400 mt-1">
              {{ monitor()!.avgResponseTime24h ? monitor()!.avgResponseTime24h + 'ms' : '—' }}
            </div>
          </div>
        </div>

        <!-- Performance Latency Area Chart -->
        <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <app-icon name="zap" iconClass="w-4 h-4 text-amber-400" />
              <h2 class="text-sm font-bold text-slate-200">Response Time Telemetry (ms)</h2>
            </div>
            <span class="text-xs text-slate-400">Last 60 check events</span>
          </div>

          <app-latency-chart [heartbeats]="heartbeats()" />

          <div class="pt-4 border-t border-slate-800">
            <div class="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>Historical Heartbeat Stream</span>
              <span>{{ heartbeats().length }} records</span>
            </div>
            <app-segmented-heartbeat-bar [heartbeats]="heartbeats()" [barsCount]="50" />
          </div>
        </div>

        <!-- Incident History Timeline -->
        <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <app-icon name="alert-triangle" iconClass="w-4 h-4 text-rose-400" />
              <h2 class="text-sm font-bold text-slate-200">Incident History</h2>
            </div>
            <span class="text-xs text-slate-400">{{ incidents().length }} recorded</span>
          </div>

          @if (incidents().length === 0) {
            <div class="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <app-icon name="check-circle-2" iconClass="w-4 h-4 text-emerald-400" />
              <span>No incidents recorded for this monitor. Pristine uptime history!</span>
            </div>
          } @else {
            <div class="space-y-3">
              @for (incident of incidents(); track incident._id) {
                <div
                  class="p-4 rounded-xl border"
                  [class]="
                    incident.status === 'OPEN' || incident.status === 'INVESTIGATING'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  "
                >
                  <div class="flex items-start justify-between gap-4">
                    <div>
                      <div class="flex items-center gap-2">
                        <span
                          class="text-xs px-2 py-0.5 rounded font-bold uppercase"
                          [class]="
                            incident.status === 'OPEN' || incident.status === 'INVESTIGATING'
                              ? 'bg-rose-500 text-white'
                              : 'bg-emerald-500/20 text-emerald-400'
                          "
                        >
                          {{ incident.status }}
                        </span>
                        <span class="font-semibold text-sm text-slate-100">{{ incident.cause }}</span>
                      </div>
                      <p class="text-xs text-slate-400 mt-1">{{ incident.rootCauseSummary }}</p>
                    </div>

                    <div class="text-right text-xs text-slate-400 shrink-0">
                      <div>Started: {{ formatDate(incident.startedAt) }}</div>
                      @if (incident.resolvedAt) {
                        <div class="text-emerald-400 font-medium">
                          Duration: {{ formatDuration(incident.durationSeconds) }}
                        </div>
                      }
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <app-confirm-modal
          [isOpen]="showDeleteModal()"
          title="Delete Monitor Permanently?"
          message="Are you sure you want to delete this monitor? All collected latency metrics, SSL monitoring logs, and incident records will be deleted forever."
          [itemName]="monitor()!.name + ' (' + monitor()!.url + ')'"
          confirmText="Delete Monitor"
          [isLoading]="isDeleting()"
          (confirmed)="handleConfirmDelete()"
          (closed)="showDeleteModal.set(false)"
        />
      </div>
    }
  `,
})
export class MonitorDetailPageComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private http = inject(HttpClient);
  private toast = inject(ToastService);

  readonly monitor = signal<Monitor | null>(null);
  readonly heartbeats = signal<Heartbeat[]>([]);
  readonly incidents = signal<Incident[]>([]);
  readonly isLoading = signal(true);
  readonly isChecking = signal(false);
  readonly isDeleting = signal(false);
  readonly showDeleteModal = signal(false);

  private monitorId = '';
  private intervalId?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.monitorId = this.route.snapshot.paramMap.get('id') || '';
    this.fetchDetails();
    this.intervalId = setInterval(() => this.fetchDetails(), 10000);
  }

  ngOnDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  async fetchDetails(): Promise<void> {
    if (!this.monitorId) return;
    try {
      const [monitorRes, heartbeatsRes, incidentsRes] = await Promise.all([
        firstValueFrom(this.http.get<ApiResponse<Monitor>>(`/api/monitors/${this.monitorId}`)),
        firstValueFrom(
          this.http.get<ApiResponse<Heartbeat[]>>(`/api/monitors/${this.monitorId}/heartbeats?limit=60`)
        ),
        firstValueFrom(this.http.get<ApiResponse<Incident[]>>('/api/incidents')),
      ]);

      this.monitor.set(monitorRes.data);
      this.heartbeats.set(heartbeatsRes.data);

      const related = incidentsRes.data.filter((inc) => {
        const monId = typeof inc.monitorId === 'object' ? inc.monitorId._id : inc.monitorId;
        return monId === this.monitorId;
      });
      this.incidents.set(related);
    } catch (err) {
      console.error('Failed to load monitor details:', err);
    } finally {
      this.isLoading.set(false);
    }
  }

  async handleCheckNow(): Promise<void> {
    this.isChecking.set(true);
    const toastId = this.toast.loading(`Probing ${this.monitor()?.name || 'endpoint'}...`);
    try {
      const res = await firstValueFrom(
        this.http.post<
          ApiResponse<{
            probeResult: { isReachable: boolean; statusCode: number; responseTimeMs: number; errorMessage?: string };
          }>
        >(`/api/monitors/${this.monitorId}/check-now`, {})
      );
      const probe = res.data.probeResult;
      if (probe.isReachable) {
        this.toast.success(`Success! HTTP ${probe.statusCode} in ${probe.responseTimeMs}ms`, {
          id: toastId,
        });
      } else {
        this.toast.error(`Probe failed: ${probe.errorMessage || 'HTTP failure'}`, { id: toastId });
      }
      await this.fetchDetails();
    } catch (err) {
      this.toast.error(`Check failed: ${extractErrorMessage(err)}`, { id: toastId });
    } finally {
      this.isChecking.set(false);
    }
  }

  async handleToggle(): Promise<void> {
    try {
      await firstValueFrom(this.http.patch(`/api/monitors/${this.monitorId}/toggle`, {}));
      this.toast.success(this.monitor()?.isActive ? 'Monitor paused' : 'Monitor resumed');
      await this.fetchDetails();
    } catch (err) {
      this.toast.error(`Toggle failed: ${extractErrorMessage(err)}`);
    }
  }

  async handleConfirmDelete(): Promise<void> {
    this.isDeleting.set(true);
    const toastId = this.toast.loading('Deleting monitor and metrics...');
    try {
      await firstValueFrom(this.http.delete(`/api/monitors/${this.monitorId}`));
      this.toast.success('Monitor deleted successfully', { id: toastId });
      await this.router.navigate(['/']);
    } catch (err) {
      this.toast.error(`Delete failed: ${extractErrorMessage(err)}`, { id: toastId });
      this.isDeleting.set(false);
    }
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleString();
  }

  formatDuration(seconds?: number): string {
    if (!seconds) return 'under 1m';
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  }
}
