import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiResponse, AuditLog } from '../models/pulsewatch.models';
import { AppIconComponent } from '../components/common/app-icon.component';

@Component({
  selector: 'app-audit-logs-page',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-xl font-bold text-slate-100 flex items-center gap-2">
            <app-icon name="scroll-text" iconClass="w-5 h-5 text-sky-400" />
            Security & Audit Trail
          </h1>
          <p class="text-xs text-slate-400 mt-1">
            Immutable log of system modifications, monitor configurations, and authentication events.
          </p>
        </div>

        <button
          type="button"
          (click)="fetchLogs()"
          [disabled]="isLoading()"
          class="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200"
          title="Refresh audit logs"
        >
          <app-icon
            name="refresh-cw"
            [iconClass]="isLoading() ? 'w-4 h-4 animate-spin text-sky-400' : 'w-4 h-4'"
          />
        </button>
      </div>

      <!-- Audit Log Table -->
      <div class="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        @if (isLoading()) {
          <div class="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <app-icon name="refresh-cw" iconClass="w-6 h-6 animate-spin text-sky-400" />
            <span class="text-sm">Retrieving audit events...</span>
          </div>
        } @else if (logs().length === 0) {
          <div class="p-12 text-center text-xs text-slate-400">No audit records captured yet.</div>
        } @else {
          <div class="divide-y divide-slate-800 text-xs">
            @for (log of logs(); track log._id) {
              <div class="p-4 hover:bg-slate-800/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="space-y-1">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-800 text-sky-400 border border-slate-700 font-semibold">
                      {{ log.action }}
                    </span>
                    <span class="text-slate-200 font-medium">
                      by {{ log.userId?.name || 'System / Service Engine' }}
                    </span>
                    @if (log.userId?.role) {
                      <span class="text-[10px] text-slate-400 bg-slate-950 px-1.5 py-0.5 rounded">
                        {{ log.userId!.role }}
                      </span>
                    }
                  </div>
                  @if (hasDetails(log.details)) {
                    <div class="text-[11px] font-mono text-slate-400 bg-slate-950/60 p-2 rounded border border-slate-800/60 max-w-xl break-all">
                      {{ formatDetails(log.details) }}
                    </div>
                  }
                </div>

                <div class="text-right text-[11px] text-slate-400 shrink-0">
                  <div>{{ formatDate(log.createdAt) }}</div>
                  @if (log.ipAddress) {
                    <div class="text-slate-500 font-mono">IP: {{ log.ipAddress }}</div>
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class AuditLogsPageComponent implements OnInit {
  private http = inject(HttpClient);

  readonly logs = signal<AuditLog[]>([]);
  readonly isLoading = signal(true);

  ngOnInit(): void {
    this.fetchLogs();
  }

  async fetchLogs(): Promise<void> {
    this.isLoading.set(true);
    try {
      const res = await firstValueFrom(this.http.get<ApiResponse<AuditLog[]>>('/api/audit?limit=60'));
      this.logs.set(res.data);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      this.isLoading.set(false);
    }
  }

  hasDetails(details: Record<string, unknown> | undefined): boolean {
    return !!details && Object.keys(details).length > 0;
  }

  formatDetails(details: Record<string, unknown>): string {
    return JSON.stringify(details);
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleString();
  }
}
