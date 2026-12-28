import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AppIconComponent } from '../common/app-icon.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, AppIconComponent],
  template: `
    <!-- Mobile Backdrop -->
    @if (mobileOpen) {
      <div
        class="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm md:hidden"
        (click)="closed.emit()"
      ></div>
    }

    <aside
      class="fixed md:sticky top-0 md:top-16 left-0 z-50 md:z-30 w-64 h-screen md:h-[calc(100vh-4rem)] border-r border-slate-800 bg-slate-900 md:bg-slate-900/40 flex flex-col justify-between p-4 transition-transform duration-200 ease-out"
      [class.-translate-x-full]="!mobileOpen"
      [class.translate-x-0]="mobileOpen"
      [class.md:translate-x-0]="true"
    >
      <div class="space-y-5">
        <!-- Mobile Drawer Brand Header -->
        <div class="flex md:hidden items-center justify-between pb-3 border-b border-slate-800">
          <div class="flex items-center gap-2.5">
            <div class="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-600 shadow-lg shadow-sky-500/20">
              <app-icon name="activity" iconClass="w-4 h-4 text-white" />
            </div>
            <span class="font-bold text-base tracking-tight text-slate-100">PulseWatch</span>
          </div>
          <button
            type="button"
            (click)="closed.emit()"
            class="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            aria-label="Close navigation menu"
          >
            <app-icon name="x" iconClass="w-4 h-4" />
          </button>
        </div>

        <div class="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          Platform Operations
        </div>

        <nav class="space-y-1">
          <a
            routerLink="/"
            (click)="closed.emit()"
            routerLinkActive="bg-sky-500/10 text-sky-400 border border-sky-500/20"
            [routerLinkActiveOptions]="{ exact: true }"
            class="flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all group text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
          >
            <div class="flex items-center gap-3">
              <app-icon name="layout-dashboard" iconClass="w-4 h-4 transition-transform group-hover:scale-110" />
              <span>Overview & Monitors</span>
            </div>
          </a>

          <a
            routerLink="/incidents"
            (click)="closed.emit()"
            routerLinkActive="bg-sky-500/10 text-sky-400 border border-sky-500/20"
            class="flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all group text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
          >
            <div class="flex items-center gap-3">
              <app-icon name="alert-triangle" iconClass="w-4 h-4 transition-transform group-hover:scale-110" />
              <span>Incidents Center</span>
            </div>
            @if (activeIncidentsCount > 0) {
              <span class="px-2 py-0.5 text-xs font-bold rounded-full bg-rose-500 text-white animate-pulse">
                {{ activeIncidentsCount }}
              </span>
            }
          </a>

          <a
            routerLink="/team"
            (click)="closed.emit()"
            routerLinkActive="bg-sky-500/10 text-sky-400 border border-sky-500/20"
            class="flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all group text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
          >
            <div class="flex items-center gap-3">
              <app-icon name="users" iconClass="w-4 h-4 transition-transform group-hover:scale-110" />
              <span>Team & RBAC</span>
            </div>
          </a>

          <a
            routerLink="/audit"
            (click)="closed.emit()"
            routerLinkActive="bg-sky-500/10 text-sky-400 border border-sky-500/20"
            class="flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all group text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
          >
            <div class="flex items-center gap-3">
              <app-icon name="scroll-text" iconClass="w-4 h-4 transition-transform group-hover:scale-110" />
              <span>Audit Trail</span>
            </div>
          </a>

          <a
            routerLink="/settings"
            (click)="closed.emit()"
            routerLinkActive="bg-sky-500/10 text-sky-400 border border-sky-500/20"
            class="flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all group text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
          >
            <div class="flex items-center gap-3">
              <app-icon name="settings" iconClass="w-4 h-4 transition-transform group-hover:scale-110" />
              <span>Profile & Settings</span>
            </div>
          </a>
        </nav>
      </div>

      <div class="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800/80 space-y-2">
        <div class="flex items-center justify-between text-xs text-slate-400">
          <span class="flex items-center gap-1.5 font-medium text-slate-300">
            <app-icon name="server" iconClass="w-3.5 h-3.5 text-sky-400" />
            Worker Engine
          </span>
          <span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
            Online
          </span>
        </div>
        <p class="text-[11px] text-slate-400 leading-relaxed">
          Concurrent HTTP probes active with SSL verification & incident dispatching.
        </p>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  @Input() activeIncidentsCount = 0;
  @Input() mobileOpen = false;
  @Output() closed = new EventEmitter<void>();
}
