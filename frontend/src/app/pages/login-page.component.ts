import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { extractErrorMessage } from '../utils/error.util';
import { AppIconComponent } from '../components/common/app-icon.component';
import { ThemeToggleComponent } from '../components/common/theme-toggle.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [FormsModule, RouterLink, AppIconComponent, ThemeToggleComponent],
  template: `
    <div class="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative">
      <div class="absolute top-4 right-4">
        <app-theme-toggle [showLabel]="true" />
      </div>
      <div class="w-full max-w-md space-y-6">
        <!-- Logo & Headline -->
        <div class="text-center space-y-2">
          <div class="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 shadow-xl shadow-sky-500/25 mb-1">
            <app-icon name="activity" iconClass="w-6 h-6 text-white" />
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-100">Sign in to PulseWatch</h1>
          <p class="text-xs text-slate-400">
            Real-time Website & API Monitoring Platform
          </p>
        </div>

        <!-- Demo Quick-Fill Pill -->
        <div class="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-between text-xs text-sky-300">
          <div>
            <span class="font-semibold block text-sky-200">Demo Account Available</span>
            <span class="text-[11px] text-sky-400/80">admin&#64;pulsewatch.dev • Password123!</span>
          </div>
          <button
            type="button"
            (click)="handleFillDemo()"
            class="px-2.5 py-1 bg-sky-500 text-white rounded-lg font-medium text-[11px] hover:bg-sky-400 transition-colors"
          >
            Fill Demo
          </button>
        </div>

        <!-- Form Card -->
        <div class="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl">
          @if (error()) {
            <div class="mb-4 p-3 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-lg">
              {{ error() }}
            </div>
          }

          <form (ngSubmit)="handleSubmit()" class="space-y-4">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
              <div class="relative">
                <app-icon name="mail" iconClass="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  name="email"
                  placeholder="admin&#64;pulsewatch.dev"
                  [(ngModel)]="email"
                  class="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500 placeholder:text-slate-600"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Password</label>
              <div class="relative">
                <app-icon name="lock" iconClass="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  [type]="showPassword() ? 'text' : 'password'"
                  required
                  name="password"
                  placeholder="••••••••••••"
                  [(ngModel)]="password"
                  class="w-full pl-9 pr-10 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500 placeholder:text-slate-600"
                />
                <button
                  type="button"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" iconClass="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="submit"
              [disabled]="isLoading()"
              class="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-sm transition-colors shadow-lg shadow-sky-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{{ isLoading() ? 'Signing In...' : 'Sign In' }}</span>
              <app-icon name="arrow-right" iconClass="w-4 h-4" />
            </button>
          </form>
        </div>

        <!-- Link to Register -->
        <p class="text-center text-xs text-slate-500">
          Don't have an account yet?
          <a routerLink="/register" class="text-sky-400 hover:underline font-medium">
            Create an Organization
          </a>
        </p>
      </div>
    </div>
  `,
})
export class LoginPageComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  email = '';
  password = '';
  readonly showPassword = signal(false);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  handleFillDemo(): void {
    this.email = 'admin@pulsewatch.dev';
    this.password = 'Password123!';
    this.toast.success('Demo credentials loaded!');
  }

  async handleSubmit(): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);

    const toastId = this.toast.loading('Authenticating...');
    try {
      await this.auth.login(this.email, this.password);
      this.toast.success('Welcome back to PulseWatch!', { id: toastId });
      await this.router.navigate(['/']);
    } catch (err) {
      const errMsg = extractErrorMessage(err, 'Login failed');
      this.error.set(errMsg);
      this.toast.error(errMsg, { id: toastId });
    } finally {
      this.isLoading.set(false);
    }
  }
}
