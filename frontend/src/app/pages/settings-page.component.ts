import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiResponse, User } from '../models/pulsewatch.models';
import { AuthService } from '../services/auth.service';
import { ThemeService } from '../services/theme.service';
import { ToastService } from '../services/toast.service';
import { extractErrorMessage } from '../utils/error.util';
import { AppIconComponent } from '../components/common/app-icon.component';

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
];

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [FormsModule, AppIconComponent],
  template: `
    <div class="space-y-8 max-w-4xl">
      <!-- Header -->
      <div>
        <h1 class="text-xl font-bold text-slate-100 flex items-center gap-2">
          <app-icon name="user" iconClass="w-5 h-5 text-sky-400" />
          Account & Profile Settings
        </h1>
        <p class="text-xs text-slate-400 mt-1">
          Manage your personal profile, avatar, security credentials, and organization preferences.
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- Left 2 Cols: Profile & Password Forms -->
        <div class="md:col-span-2 space-y-6">
          <!-- Card 1: Profile Information & Photo -->
          <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-sm space-y-6">
            <div class="flex items-center justify-between pb-4 border-b border-slate-800/80">
              <div>
                <h2 class="text-sm font-bold text-slate-100">Personal Information</h2>
                <p class="text-xs text-slate-400">Update your public name and display avatar</p>
              </div>
              <span class="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20">
                {{ auth.user()?.role }}
              </span>
            </div>

            <form (ngSubmit)="handleSaveProfile()" class="space-y-5">
              <!-- Avatar Selector -->
              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-2">Profile Photo</label>
                <div class="flex flex-col sm:flex-row items-center gap-5">
                  <div class="relative group cursor-pointer" (click)="fileInput.click()">
                    <div class="w-20 h-20 rounded-2xl overflow-hidden bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-slate-300 shadow-xl group-hover:border-sky-500 transition-colors">
                      @if (avatarUrl) {
                        <img [src]="avatarUrl" [alt]="name" class="w-full h-full object-cover" />
                      } @else {
                        <span class="text-2xl font-bold">
                          {{ name ? name.slice(0, 2).toUpperCase() : 'PW' }}
                        </span>
                      }
                    </div>
                    <div class="absolute inset-0 bg-slate-950/60 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-sky-400">
                      <app-icon name="camera" iconClass="w-5 h-5" />
                    </div>
                  </div>

                  <div class="space-y-2 flex-1 text-center sm:text-left">
                    <input
                      #fileInput
                      type="file"
                      accept="image/*"
                      (change)="handleImageFileChange($event)"
                      class="hidden"
                    />
                    <button
                      type="button"
                      (click)="fileInput.click()"
                      class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors border border-slate-700"
                    >
                      <app-icon name="upload" iconClass="w-3.5 h-3.5 text-sky-400" />
                      Upload New Photo
                    </button>
                    <span class="text-[11px] text-slate-400 block">PNG, JPG, WebP up to 2MB</span>

                    <div class="pt-2">
                      <span class="text-[11px] font-medium text-slate-400 flex items-center gap-1 mb-1.5 justify-center sm:justify-start">
                        <app-icon name="sparkles" iconClass="w-3 h-3 text-amber-400" />
                        Or pick a quick avatar:
                      </span>
                      <div class="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                        @for (url of avatarPresets; track $index) {
                          <button
                            type="button"
                            (click)="avatarUrl = url"
                            class="w-7 h-7 rounded-full overflow-hidden border-2 transition-all"
                            [class]="
                              avatarUrl === url
                                ? 'border-sky-400 scale-110 shadow-lg shadow-sky-500/25'
                                : 'border-slate-700 hover:border-slate-500 opacity-70 hover:opacity-100'
                            "
                          >
                            <img [src]="url" [alt]="'Preset ' + $index" class="w-full h-full object-cover" />
                          </button>
                        }
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Name & Email Inputs -->
              <div class="space-y-3 pt-2">
                <div>
                  <label class="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    name="name"
                    [(ngModel)]="name"
                    class="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label class="block text-xs font-medium text-slate-300 mb-1">
                    Email Address <span class="text-slate-500 font-normal">(Primary identifier)</span>
                  </label>
                  <input
                    type="email"
                    disabled
                    [value]="auth.user()?.email || ''"
                    class="w-full px-3.5 py-2 bg-slate-950/50 border border-slate-800/80 rounded-xl text-sm text-slate-400 cursor-not-allowed"
                  />
                </div>
              </div>

              <div class="pt-2 flex justify-end">
                <button
                  type="submit"
                  [disabled]="isSavingProfile()"
                  class="flex items-center gap-2 px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold transition-colors shadow-lg shadow-sky-500/20 disabled:opacity-50"
                >
                  <app-icon name="save" iconClass="w-4 h-4" />
                  {{ isSavingProfile() ? 'Saving...' : 'Save Profile Changes' }}
                </button>
              </div>
            </form>
          </div>

          <!-- Card 2: Security & Password -->
          <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-sm space-y-5">
            <div class="pb-4 border-b border-slate-800/80">
              <h2 class="text-sm font-bold text-slate-100 flex items-center gap-2">
                <app-icon name="lock" iconClass="w-4 h-4 text-amber-400" />
                Change Password
              </h2>
              <p class="text-xs text-slate-400">Ensure your account uses a secure password</p>
            </div>

            <form (ngSubmit)="handleChangePassword()" class="space-y-3.5">
              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">Current Password</label>
                <div class="relative">
                  <input
                    [type]="showCurrentPassword() ? 'text' : 'password'"
                    required
                    name="currentPassword"
                    placeholder="••••••••••••"
                    [(ngModel)]="currentPassword"
                    class="w-full pl-3.5 pr-10 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    (click)="showCurrentPassword.set(!showCurrentPassword())"
                    [attr.aria-label]="showCurrentPassword() ? 'Hide password' : 'Show password'"
                    class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    <app-icon [name]="showCurrentPassword() ? 'eye-off' : 'eye'" iconClass="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-medium text-slate-300 mb-1">New Password</label>
                  <div class="relative">
                    <input
                      [type]="showNewPassword() ? 'text' : 'password'"
                      required
                      name="newPassword"
                      placeholder="Min. 6 characters"
                      [(ngModel)]="newPassword"
                      class="w-full pl-3.5 pr-10 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                    <button
                      type="button"
                      (click)="showNewPassword.set(!showNewPassword())"
                      [attr.aria-label]="showNewPassword() ? 'Hide password' : 'Show password'"
                      class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-200 transition-colors"
                    >
                      <app-icon [name]="showNewPassword() ? 'eye-off' : 'eye'" iconClass="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-300 mb-1">Confirm New Password</label>
                  <div class="relative">
                    <input
                      [type]="showConfirmPassword() ? 'text' : 'password'"
                      required
                      name="confirmPassword"
                      placeholder="Re-type password"
                      [(ngModel)]="confirmPassword"
                      class="w-full pl-3.5 pr-10 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-sky-500"
                    />
                    <button
                      type="button"
                      (click)="showConfirmPassword.set(!showConfirmPassword())"
                      [attr.aria-label]="showConfirmPassword() ? 'Hide password' : 'Show password'"
                      class="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-200 transition-colors"
                    >
                      <app-icon [name]="showConfirmPassword() ? 'eye-off' : 'eye'" iconClass="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div class="pt-2 flex justify-end">
                <button
                  type="submit"
                  [disabled]="isChangingPassword()"
                  class="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors border border-slate-700 disabled:opacity-50"
                >
                  {{ isChangingPassword() ? 'Updating...' : 'Update Password' }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- Right 1 Col: Organization Details & Appearance Cards -->
        <div class="space-y-6">
          <!-- Appearance Theme Card -->
          <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-sm space-y-4">
            <div>
              <h3 class="font-bold text-sm text-slate-100">Appearance</h3>
              <p class="text-xs text-slate-400 mt-0.5">Choose your preferred dashboard theme</p>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                (click)="themeService.setTheme('dark')"
                class="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all"
                [class]="
                  themeService.isDark()
                    ? 'bg-sky-500/10 border-sky-500 text-sky-400 shadow-sm'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                "
              >
                <app-icon name="moon" iconClass="w-3.5 h-3.5" />
                Dark
              </button>
              <button
                type="button"
                (click)="themeService.setTheme('light')"
                class="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all"
                [class]="
                  !themeService.isDark()
                    ? 'bg-sky-500/10 border-sky-500 text-sky-500 shadow-sm'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                "
              >
                <app-icon name="sun" iconClass="w-3.5 h-3.5" />
                Light
              </button>
            </div>
          </div>

          <div class="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 shadow-sm space-y-4">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <app-icon name="building" iconClass="w-5 h-5" />
              </div>
              <div>
                <h3 class="font-bold text-sm text-slate-100">
                  {{ auth.organization()?.name || 'Workspace' }}
                </h3>
                <span class="text-[11px] font-mono text-slate-400">
                  {{ auth.organization()?.slug }}
                </span>
              </div>
            </div>

            <div class="pt-2 border-t border-slate-800 space-y-3 text-xs">
              <div class="flex items-center justify-between">
                <span class="text-slate-400">Subscription Plan</span>
                <span class="font-bold uppercase text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                  {{ auth.organization()?.plan || 'pro' }}
                </span>
              </div>

              <div class="flex items-center justify-between">
                <span class="text-slate-400">Your Organization Role</span>
                <span class="font-semibold capitalize text-slate-200">{{ auth.user()?.role }}</span>
              </div>

              <div class="flex items-center justify-between">
                <span class="text-slate-400">Check Interval Limit</span>
                <span class="font-semibold text-emerald-400">Every 30 seconds</span>
              </div>
            </div>

            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400 space-y-1.5">
              <div class="font-semibold text-slate-300 flex items-center gap-1.5">
                <app-icon name="shield" iconClass="w-3.5 h-3.5 text-sky-400" />
                RBAC Security Policy
              </div>
              <p class="leading-relaxed">
                As an <strong class="text-slate-200">{{ auth.user()?.role }}</strong>, you have access to manage monitors, view telemetry, and configure organizational notification channels.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class SettingsPageComponent {
  protected auth = inject(AuthService);
  protected themeService = inject(ThemeService);
  private http = inject(HttpClient);
  private toast = inject(ToastService);

  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  readonly avatarPresets = AVATAR_PRESETS;

  name = this.auth.user()?.name || '';
  avatarUrl = this.auth.user()?.avatarUrl || '';
  readonly isSavingProfile = signal(false);

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  readonly showCurrentPassword = signal(false);
  readonly showNewPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly isChangingPassword = signal(false);

  handleImageFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      this.toast.error('Image size must be under 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      this.avatarUrl = reader.result as string;
      this.toast.success('Photo ready to save! Click "Save Profile Changes".');
    };
    reader.readAsDataURL(file);
  }

  async handleSaveProfile(): Promise<void> {
    if (!this.name.trim()) {
      this.toast.error('Name cannot be empty');
      return;
    }

    this.isSavingProfile.set(true);
    const loadingToast = this.toast.loading('Saving profile updates...');
    try {
      const res = await firstValueFrom(
        this.http.put<ApiResponse<{ user: User }>>('/api/auth/profile', {
          name: this.name.trim(),
          avatarUrl: this.avatarUrl,
        })
      );
      this.auth.updateUser({
        name: res.data.user.name,
        avatarUrl: res.data.user.avatarUrl,
      });
      this.toast.success('Profile updated successfully!', { id: loadingToast });
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Failed to update profile'), { id: loadingToast });
    } finally {
      this.isSavingProfile.set(false);
    }
  }

  async handleChangePassword(): Promise<void> {
    if (!this.currentPassword) {
      this.toast.error('Please enter your current password');
      return;
    }
    if (this.newPassword.length < 6) {
      this.toast.error('New password must be at least 6 characters');
      return;
    }
    if (this.newPassword !== this.confirmPassword) {
      this.toast.error('New passwords do not match');
      return;
    }

    this.isChangingPassword.set(true);
    const loadingToast = this.toast.loading('Updating password...');
    try {
      await firstValueFrom(
        this.http.put('/api/auth/profile', {
          currentPassword: this.currentPassword,
          newPassword: this.newPassword,
        })
      );
      this.toast.success('Password changed successfully!', { id: loadingToast });
      this.currentPassword = '';
      this.newPassword = '';
      this.confirmPassword = '';
    } catch (err) {
      this.toast.error(extractErrorMessage(err, 'Failed to change password'), { id: loadingToast });
    } finally {
      this.isChangingPassword.set(false);
    }
  }
}
