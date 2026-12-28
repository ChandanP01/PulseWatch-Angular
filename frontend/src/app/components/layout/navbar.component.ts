import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { AppIconComponent } from '../common/app-icon.component';
import { ThemeToggleComponent } from '../common/theme-toggle.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, AppIconComponent, ThemeToggleComponent],
  template: `
    <header class="h-16 border-b border-slate-800 bg-slate-900/70 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between sticky top-0 z-40">
      <div class="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          (click)="menuToggled.emit()"
          aria-label="Toggle navigation menu"
          class="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors shrink-0"
        >
          <app-icon name="menu" iconClass="w-5 h-5" />
        </button>

        <a routerLink="/" class="flex items-center gap-2.5 sm:gap-3 group">
          <div class="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-600 shadow-lg shadow-sky-500/20 group-hover:scale-105 transition-transform">
            <app-icon name="activity" iconClass="w-4 h-4 sm:w-5 sm:h-5 text-white animate-pulse" />
          </div>
          <div class="flex items-center">
            <span class="font-bold text-base sm:text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
              PulseWatch
            </span>
            <span class="hidden sm:inline-block text-[10px] ml-1.5 px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20 font-semibold uppercase tracking-wider">
              SaaS
            </span>
          </div>
        </a>
      </div>

      <div class="flex items-center gap-2 sm:gap-4">
        @if (activeIncidentsCount > 0) {
          <div class="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium animate-pulse">
            <span class="w-2 h-2 rounded-full bg-rose-500"></span>
            <span>{{ activeIncidentsCount }} Service Incident Active</span>
          </div>
        } @else {
          <div class="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>All Systems Operational</span>
          </div>
        }

        <div class="flex items-center gap-1.5 sm:gap-3 pl-2 sm:pl-4 border-l border-slate-800">
          <a routerLink="/settings" class="flex items-center gap-2 sm:gap-3 group text-left">
            <div class="text-right hidden md:block">
              <div class="text-sm font-medium text-slate-200 group-hover:text-sky-400 transition-colors">
                {{ auth.user()?.name }}
              </div>
              <div class="text-xs text-slate-400 flex items-center justify-end gap-1">
                <span>{{ auth.organization()?.name || 'My Team' }}</span>
                <span class="text-[10px] uppercase font-semibold text-sky-400 bg-slate-800 px-1 rounded">
                  {{ auth.user()?.role }}
                </span>
              </div>
            </div>

            <div class="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-800 border-2 border-slate-700 group-hover:border-sky-500 transition-all flex items-center justify-center text-slate-300 font-semibold text-xs overflow-hidden shadow-md">
              @if (auth.user()?.avatarUrl) {
                <img [src]="auth.user()!.avatarUrl" [alt]="auth.user()!.name" class="w-full h-full object-cover" />
              } @else if (auth.user()?.name) {
                {{ auth.user()!.name.slice(0, 2).toUpperCase() }}
              } @else {
                <app-icon name="user" iconClass="w-4 h-4" />
              }
            </div>
          </a>

          <app-theme-toggle />

          <a
            routerLink="/settings"
            title="Profile & Settings"
            class="hidden sm:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <app-icon name="settings" iconClass="w-4 h-4" />
          </a>

          <button
            type="button"
            (click)="auth.logout(true)"
            title="Sign out"
            class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <app-icon name="log-out" iconClass="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  `,
})
export class NavbarComponent {
  @Input() activeIncidentsCount = 0;
  @Output() menuToggled = new EventEmitter<void>();
  protected auth = inject(AuthService);
}
