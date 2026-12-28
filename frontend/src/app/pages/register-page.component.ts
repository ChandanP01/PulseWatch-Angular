import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { extractErrorMessage } from '../utils/error.util';
import { AppIconComponent } from '../components/common/app-icon.component';
import { ThemeToggleComponent } from '../components/common/theme-toggle.component';

@Component({
  selector: 'app-register-page',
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
          <h1 class="text-2xl font-bold tracking-tight text-slate-100">Create your PulseWatch</h1>
          <p class="text-xs text-slate-400">
            Start monitoring websites and APIs in under 60 seconds
          </p>
        </div>

        <!-- Form Card -->
        <div class="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl">
          @if (error()) {
            <div class="mb-4 p-3 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-lg">
              {{ error() }}
            </div>
          }

          <form (ngSubmit)="handleSubmit()" class="space-y-3.5">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
              <div class="relative">
                <app-icon name="user" iconClass="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  name="name"
                  placeholder="Alex Mercer"
                  [(ngModel)]="name"
                  class="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500 placeholder:text-slate-600"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">
                Organization / Team Name (Optional)
              </label>
              <div class="relative">
                <app-icon name="building" iconClass="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="orgName"
                  placeholder="Acme Cloud Corp"
                  [(ngModel)]="orgName"
                  class="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-sky-500 placeholder:text-slate-600"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
              <div class="relative">
                <app-icon name="mail" iconClass="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  name="email"
                  placeholder="alex&#64;acme.com"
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
                  placeholder="Minimum 6 characters"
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
              class="w-full mt-2 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-semibold text-sm transition-colors shadow-lg shadow-sky-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{{ isLoading() ? 'Creating Account...' : 'Get Started Free' }}</span>
              <app-icon name="arrow-right" iconClass="w-4 h-4" />
            </button>
          </form>
        </div>

        <!-- Link to Login -->
        <p class="text-center text-xs text-slate-500">
          Already registered?
          <a routerLink="/login" class="text-sky-400 hover:underline font-medium">
            Sign In
          </a>
        </p>
      </div>
    </div>
  `,
})
export class RegisterPageComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  name = '';
  orgName = '';
  email = '';
  password = '';
  readonly showPassword = signal(false);
  readonly isLoading = signal(false);
  readonly error = signal<string | null>(null);

  async handleSubmit(): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);

    const toastId = this.toast.loading('Creating workspace & account...');
    try {
      await this.auth.register(this.name, this.email, this.password, this.orgName || undefined);
      this.toast.success(`Welcome to PulseWatch, ${this.name}!`, { id: toastId });
      await this.router.navigate(['/']);
    } catch (err) {
      const errMsg = extractErrorMessage(err, 'Registration failed');
      this.error.set(errMsg);
      this.toast.error(errMsg, { id: toastId });
    } finally {
      this.isLoading.set(false);
    }
  }
}
