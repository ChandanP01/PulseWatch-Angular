import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiResponse, DashboardOverview, Monitor } from '../models/pulsewatch.models';
import { AppIconComponent } from '../components/common/app-icon.component';
import { MonitorCardComponent } from '../components/monitors/monitor-card.component';
import { CreateMonitorModalComponent } from '../components/monitors/create-monitor-modal.component';

type FilterMode = 'ALL' | 'UP' | 'DOWN' | 'PAUSED';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    AppIconComponent,
    MonitorCardComponent,
    CreateMonitorModalComponent,
  ],
  template: `
    <div class="space-y-6">
      <!-- Top Banner: Incident Alert if any active -->
      @if (overview() && overview()!.activeIncidentsCount > 0) {
        <div class="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-rose-300">
          <div class="flex items-center gap-3">
            <app-icon name="alert-triangle" iconClass="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <span class="font-semibold text-rose-200">
                {{ overview()!.activeIncidentsCount }} Service Incident Active
              </span>
              <p class="text-xs text-rose-300/80 mt-0.5">
                One or more endpoints are failing health probes. Alerts have been dispatched.
              </p>
            </div>
          </div>
          <a
            routerLink="/incidents"
            class="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold transition-colors shrink-0"
          >
            Review Incidents
          </a>
        </div>
      }

      <!-- Metrics Overview Grid -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-sm relative overflow-hidden group">
          <div class="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Overall Uptime (24h)</span>
            <app-icon name="trending-up" iconClass="w-4 h-4 text-emerald-400" />
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-2xl font-bold text-slate-100">
              {{ overview()?.overallUptime24h ?? 100 }}%
            </span>
            <span class="text-xs text-emerald-400 font-semibold">Healthy</span>
          </div>
          <div class="mt-3 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              class="h-full bg-gradient-to-r from-emerald-500 to-sky-400 rounded-full"
              [style.width.%]="uptimeBarWidth()"
            ></div>
          </div>
        </div>

        <div class="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-sm">
          <div class="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Total Monitors</span>
            <app-icon name="activity" iconClass="w-4 h-4 text-sky-400" />
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-2xl font-bold text-slate-100">
              {{ overview()?.totalMonitors ?? 0 }}
            </span>
            <div class="flex items-center gap-2 text-xs font-medium">
              <span class="text-emerald-400 flex items-center gap-0.5">
                <app-icon name="check-circle-2" iconClass="w-3 h-3" />
                {{ overview()?.upCount ?? 0 }}
              </span>
              <span class="text-rose-400 flex items-center gap-0.5">
                <app-icon name="alert-circle" iconClass="w-3 h-3" />
                {{ overview()?.downCount ?? 0 }}
              </span>
              <span class="text-slate-400 flex items-center gap-0.5">
                <app-icon name="pause-circle" iconClass="w-3 h-3" />
                {{ overview()?.pausedCount ?? 0 }}
              </span>
            </div>
          </div>
          <p class="text-[11px] text-slate-400 mt-3">Continuously verified by worker pool</p>
        </div>

        <div class="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-sm">
          <div class="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Average Latency</span>
            <app-icon name="zap" iconClass="w-4 h-4 text-amber-400" />
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span class="text-2xl font-bold text-slate-100">
              {{ overview()?.avgResponseTimeMs ?? 0 }}ms
            </span>
            <span class="text-xs text-slate-400">across active targets</span>
          </div>
          <p class="text-[11px] text-slate-400 mt-3">Calculated over last 24 hours</p>
        </div>

        <div class="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-sm">
          <div class="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Active Incidents</span>
            <app-icon name="alert-triangle" iconClass="w-4 h-4 text-rose-400" />
          </div>
          <div class="mt-2 flex items-baseline gap-2">
            <span
              class="text-2xl font-bold"
              [class]="(overview()?.activeIncidentsCount ?? 0) > 0 ? 'text-rose-400' : 'text-slate-100'"
            >
              {{ overview()?.activeIncidentsCount ?? 0 }}
            </span>
            <span class="text-xs text-slate-400">unresolved</span>
          </div>
          <p class="text-[11px] text-slate-400 mt-3">
            {{
              (overview()?.activeIncidentsCount ?? 0) === 0
                ? 'Zero active incidents'
                : 'Requires engineer attention'
            }}
          </p>
        </div>
      </div>

      <!-- Action Bar -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div class="flex flex-wrap items-center gap-3">
          <div class="relative w-full sm:w-64">
            <app-icon name="search" iconClass="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter monitors..."
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
              class="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div class="w-full sm:w-auto grid grid-cols-4 sm:flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
            @for (mode of filterModes; track mode) {
              <button
                type="button"
                (click)="filter.set(mode)"
                class="px-3 py-1 rounded-md font-medium transition-colors"
                [class]="
                  filter() === mode
                    ? 'bg-slate-800 text-sky-400 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                "
              >
                {{
                  mode === 'ALL'
                    ? 'All'
                    : mode === 'UP'
                      ? 'Up'
                      : mode === 'DOWN'
                        ? 'Down'
                        : 'Paused'
                }}
              </button>
            }
          </div>
        </div>

        <button
          type="button"
          (click)="isModalOpen.set(true)"
          class="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold transition-colors shadow-lg shadow-sky-500/20 shrink-0"
        >
          <app-icon name="plus" iconClass="w-4 h-4" />
          <span>Add Monitor</span>
        </button>
      </div>

      <!-- Monitors List -->
      <div class="space-y-3">
        @if (isLoading()) {
          <div class="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <app-icon name="refresh-cw" iconClass="w-6 h-6 animate-spin text-sky-400" />
            <span class="text-sm">Loading monitoring telemetry...</span>
          </div>
        } @else if (filteredMonitors().length === 0) {
          <div class="p-12 text-center border border-dashed border-slate-800 rounded-2xl space-y-3">
            <app-icon name="activity" iconClass="w-8 h-8 text-slate-500 mx-auto" />
            <div class="text-sm font-medium text-slate-300">No monitors match criteria</div>
            <p class="text-xs text-slate-400 max-w-sm mx-auto">
              Get started by registering a website URL or API endpoint for automated 24/7 uptime audits.
            </p>
            <button
              type="button"
              (click)="isModalOpen.set(true)"
              class="px-4 py-2 rounded-lg bg-sky-500 text-white text-xs font-semibold hover:bg-sky-400 transition-colors"
            >
              Add First Monitor
            </button>
          </div>
        } @else {
          @for (monitor of filteredMonitors(); track monitor._id) {
            <app-monitor-card [monitor]="monitor" (refreshed)="fetchData()" />
          }
        }
      </div>

      <app-create-monitor-modal
        [isOpen]="isModalOpen()"
        (closed)="isModalOpen.set(false)"
        (created)="fetchData()"
      />
    </div>
  `,
})
export class DashboardPageComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);

  readonly monitors = signal<Monitor[]>([]);
  readonly overview = signal<DashboardOverview | null>(null);
  readonly filter = signal<FilterMode>('ALL');
  readonly search = signal('');
  readonly isLoading = signal(true);
  readonly isModalOpen = signal(false);

  readonly filterModes: FilterMode[] = ['ALL', 'UP', 'DOWN', 'PAUSED'];

  readonly uptimeBarWidth = computed(() => Math.min(100, this.overview()?.overallUptime24h ?? 100));

  readonly filteredMonitors = computed(() => {
    const query = this.search().toLowerCase();
    const mode = this.filter();
    return this.monitors().filter((m) => {
      const matchesSearch =
        m.name.toLowerCase().includes(query) || m.url.toLowerCase().includes(query);
      if (!matchesSearch) return false;
      if (mode === 'ALL') return true;
      if (mode === 'PAUSED') return !m.isActive || m.currentStatus === 'PAUSED';
      return m.isActive && m.currentStatus === mode;
    });
  });

  private intervalId?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.fetchData();
    this.intervalId = setInterval(() => this.fetchData(), 10000);
  }

  ngOnDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  async fetchData(): Promise<void> {
    try {
      const [monitorsRes, overviewRes] = await Promise.all([
        firstValueFrom(this.http.get<ApiResponse<Monitor[]>>('/api/monitors')),
        firstValueFrom(this.http.get<ApiResponse<DashboardOverview>>('/api/analytics/overview')),
      ]);
      this.monitors.set(monitorsRes.data);
      this.overview.set(overviewRes.data);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      this.isLoading.set(false);
    }
  }
}
