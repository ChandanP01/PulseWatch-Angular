import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiResponse, Incident } from '../models/pulsewatch.models';
import { ToastService } from '../services/toast.service';
import { extractErrorMessage } from '../utils/error.util';
import { AppIconComponent } from '../components/common/app-icon.component';

type IncidentFilter = 'ALL' | 'ACTIVE' | 'RESOLVED';

@Component({
  selector: 'app-incidents-page',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-xl font-bold text-slate-100 flex items-center gap-2">
            <app-icon name="shield-alert" iconClass="w-5 h-5 text-rose-400" />
            Incidents Center
          </h1>
          <p class="text-xs text-slate-400 mt-1">
            Real-time downtime detection, diagnostic root-cause logs, and resolution tracking.
          </p>
        </div>

        <div class="flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-xs self-start">
          @for (mode of filterModes; track mode) {
            <button
              type="button"
              (click)="filter.set(mode)"
              class="px-3 py-1.5 rounded-md font-medium transition-colors"
              [class]="
                filter() === mode
                  ? 'bg-slate-800 text-sky-400 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              "
            >
              {{ mode === 'ALL' ? 'All Incidents' : mode === 'ACTIVE' ? 'Active / Open' : 'Resolved' }}
            </button>
          }
        </div>
      </div>

      <!-- Incidents List -->
      <div class="space-y-3">
        @if (isLoading()) {
          <div class="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <app-icon name="refresh-cw" iconClass="w-6 h-6 animate-spin text-sky-400" />
            <span class="text-sm">Loading incident telemetry...</span>
          </div>
        } @else if (filtered().length === 0) {
          <div class="p-12 text-center border border-dashed border-slate-800 rounded-2xl space-y-2">
            <app-icon name="check-circle-2" iconClass="w-8 h-8 text-emerald-400 mx-auto" />
            <div class="text-sm font-semibold text-slate-200">
              {{ filter() === 'ACTIVE' ? 'No active incidents' : 'No incidents found' }}
            </div>
            <p class="text-xs text-slate-400 max-w-sm mx-auto">
              All monitored endpoints and APIs are operating normally.
            </p>
          </div>
        } @else {
          @for (inc of filtered(); track inc._id) {
            <div
              class="p-5 rounded-2xl border transition-all"
              [class]="
                inc.status === 'OPEN'
                  ? 'bg-rose-500/10 border-rose-500/30'
                  : inc.status === 'INVESTIGATING'
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : 'bg-slate-900/60 border-slate-800'
              "
            >
              <div class="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <span
                      class="text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase"
                      [class]="
                        inc.status === 'OPEN'
                          ? 'bg-rose-500 text-white'
                          : inc.status === 'INVESTIGATING'
                            ? 'bg-amber-500 text-slate-950 font-extrabold'
                            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      "
                    >
                      {{ inc.status }}
                    </span>
                    <h3 class="font-bold text-slate-100 text-base">{{ getMonitorName(inc) }}</h3>
                    <span class="text-xs text-rose-400 font-semibold">• {{ inc.cause }}</span>
                  </div>

                  @if (getMonitorUrl(inc)) {
                    <p class="text-xs text-slate-400 font-mono mt-1">{{ getMonitorUrl(inc) }}</p>
                  }

                  <p class="text-xs text-slate-300 mt-2 bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/80">
                    <span class="font-semibold text-slate-400">Diagnosis: </span>
                    {{ inc.rootCauseSummary }}
                  </p>

                  @if (inc.acknowledgedBy) {
                    <p class="text-[11px] text-amber-400/90 mt-2">
                      Investigated by {{ inc.acknowledgedBy.name }} ({{ formatTime(inc.acknowledgedAt!) }})
                    </p>
                  }
                </div>

                <div class="flex flex-col items-start md:items-end gap-3 shrink-0">
                  <div class="text-xs text-slate-400 space-y-0.5 text-left md:text-right">
                    <div>
                      Started:
                      <span class="text-slate-200">{{ formatDate(inc.startedAt) }}</span>
                    </div>
                    @if (inc.status === 'RESOLVED' && inc.resolvedAt) {
                      <div>
                        Resolved:
                        <span class="text-emerald-400 font-medium">{{ formatDate(inc.resolvedAt) }}</span>
                      </div>
                    }
                    @if (inc.durationSeconds) {
                      <div class="text-slate-300 font-semibold flex items-center gap-1 md:justify-end">
                        <app-icon name="clock" iconClass="w-3.5 h-3.5 text-slate-500" />
                        Duration: {{ formatDuration(inc.durationSeconds) }}
                      </div>
                    } @else {
                      <div class="text-rose-400 font-semibold animate-pulse">Ongoing outage</div>
                    }
                  </div>

                  @if (inc.status === 'OPEN') {
                    <button
                      type="button"
                      (click)="handleAcknowledge(inc._id)"
                      [disabled]="acknowledgingId() === inc._id"
                      class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors shadow-lg shadow-amber-500/20 disabled:opacity-50"
                    >
                      <app-icon name="check" iconClass="w-3.5 h-3.5" />
                      {{ acknowledgingId() === inc._id ? 'Acknowledging...' : 'Acknowledge Incident' }}
                    </button>
                  }
                </div>
              </div>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class IncidentsPageComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private toast = inject(ToastService);

  readonly incidents = signal<Incident[]>([]);
  readonly filter = signal<IncidentFilter>('ALL');
  readonly isLoading = signal(true);
  readonly acknowledgingId = signal<string | null>(null);

  readonly filterModes: IncidentFilter[] = ['ALL', 'ACTIVE', 'RESOLVED'];

  readonly filtered = computed(() => {
    const mode = this.filter();
    return this.incidents().filter((inc) => {
      if (mode === 'ACTIVE') return inc.status === 'OPEN' || inc.status === 'INVESTIGATING';
      if (mode === 'RESOLVED') return inc.status === 'RESOLVED';
      return true;
    });
  });

  private intervalId?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.fetchIncidents();
    this.intervalId = setInterval(() => this.fetchIncidents(), 10000);
  }

  ngOnDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  async fetchIncidents(): Promise<void> {
    try {
      const res = await firstValueFrom(this.http.get<ApiResponse<Incident[]>>('/api/incidents'));
      this.incidents.set(res.data);
    } catch (err) {
      console.error('Failed to fetch incidents:', err);
    } finally {
      this.isLoading.set(false);
    }
  }

  async handleAcknowledge(incidentId: string): Promise<void> {
    this.acknowledgingId.set(incidentId);
    const toastId = this.toast.loading('Acknowledging incident...');
    try {
      await firstValueFrom(this.http.post(`/api/incidents/${incidentId}/acknowledge`, {}));
      this.toast.success('Incident marked as Investigating', { id: toastId });
      await this.fetchIncidents();
    } catch (err) {
      this.toast.error(`Acknowledge failed: ${extractErrorMessage(err)}`, { id: toastId });
    } finally {
      this.acknowledgingId.set(null);
    }
  }

  getMonitorName(inc: Incident): string {
    return typeof inc.monitorId === 'object' ? inc.monitorId.name : 'Target Monitor';
  }

  getMonitorUrl(inc: Incident): string {
    return typeof inc.monitorId === 'object' ? inc.monitorId.url : '';
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleString();
  }

  formatTime(iso: string): string {
    return new Date(iso).toLocaleTimeString();
  }

  formatDuration(seconds: number): string {
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  }
}
