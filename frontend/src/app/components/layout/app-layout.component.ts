import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterOutlet } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { NavbarComponent } from './navbar.component';
import { SidebarComponent } from './sidebar.component';
import { ApiResponse, DashboardOverview } from '../../models/pulsewatch.models';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, SidebarComponent],
  template: `
    <div class="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <app-navbar [activeIncidentsCount]="activeIncidentsCount()" />
      <div class="flex flex-1">
        <app-sidebar [activeIncidentsCount]="activeIncidentsCount()" />
        <main class="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full overflow-y-auto">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AppLayoutComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  readonly activeIncidentsCount = signal(0);
  private intervalId?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.fetchOverview();
    this.intervalId = setInterval(() => this.fetchOverview(), 15000);
  }

  ngOnDestroy(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  private async fetchOverview(): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http.get<ApiResponse<DashboardOverview>>('/api/analytics/overview')
      );
      this.activeIncidentsCount.set(res.data.activeIncidentsCount || 0);
    } catch {
      // Ignore background refresh errors
    }
  }
}
