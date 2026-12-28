import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiResponse, User, UserRole } from '../models/pulsewatch.models';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { extractErrorMessage } from '../utils/error.util';
import { AppIconComponent } from '../components/common/app-icon.component';
import { ConfirmModalComponent } from '../components/common/confirm-modal.component';

@Component({
  selector: 'app-team-page',
  standalone: true,
  imports: [FormsModule, AppIconComponent, ConfirmModalComponent],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-xl font-bold text-slate-100 flex items-center gap-2">
            <app-icon name="users" iconClass="w-5 h-5 text-sky-400" />
            Team Management & RBAC
          </h1>
          <p class="text-xs text-slate-400 mt-1">
            Manage teammates and configure role-based access control for {{ auth.organization()?.name }}.
          </p>
        </div>

        @if (canManage()) {
          <button
            type="button"
            (click)="openInvite()"
            class="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold transition-colors shadow-lg shadow-sky-500/20 shrink-0 self-start sm:self-auto"
          >
            <app-icon name="user-plus" iconClass="w-4 h-4" />
            Invite Teammate
          </button>
        }
      </div>

      <!-- Plan & Members Overview -->
      <div class="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
            <app-icon name="shield" iconClass="w-5 h-5" />
          </div>
          <div>
            <div class="text-sm font-semibold text-slate-200">
              {{ auth.organization()?.name }} •
              <span class="uppercase text-sky-400">{{ auth.organization()?.plan }} Plan</span>
            </div>
            <div class="text-xs text-slate-400">{{ members().length }} active seat(s) assigned</div>
          </div>
        </div>
      </div>

      <!-- Members Table -->
      <div class="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        @if (isLoading()) {
          <div class="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <app-icon name="refresh-cw" iconClass="w-6 h-6 animate-spin text-sky-400" />
            <span class="text-sm">Loading team roster...</span>
          </div>
        } @else {
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-950/60 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
              <tr>
                <th class="py-3 px-4">Member</th>
                <th class="py-3 px-4">Email</th>
                <th class="py-3 px-4">Role</th>
                @if (canManage()) {
                  <th class="py-3 px-4 text-right">Actions</th>
                }
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-800 text-slate-200">
              @for (member of members(); track member.id) {
                <tr class="hover:bg-slate-800/30 transition-colors">
                  <td class="py-3.5 px-4 font-medium flex items-center gap-2.5">
                    <div class="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-bold text-[10px]">
                      {{ member.name.slice(0, 2).toUpperCase() }}
                    </div>
                    <span>{{ member.name }}</span>
                    @if (member.id === auth.user()?.id) {
                      <span class="text-[10px] text-sky-400 bg-sky-500/10 px-1.5 py-0.5 rounded border border-sky-500/20">
                        You
                      </span>
                    }
                  </td>
                  <td class="py-3.5 px-4 text-slate-400">{{ member.email }}</td>
                  <td class="py-3.5 px-4">
                    @if (canManage() && member.role !== 'owner' && member.id !== auth.user()?.id) {
                      <select
                        [ngModel]="member.role"
                        (ngModelChange)="handleRoleChange(member.id, $event)"
                        class="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                      >
                        <option value="admin">admin</option>
                        <option value="member">member</option>
                        <option value="viewer">viewer</option>
                      </select>
                    } @else {
                      <span
                        class="px-2 py-0.5 rounded text-[11px] font-semibold uppercase"
                        [class]="
                          member.role === 'owner'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : member.role === 'admin'
                              ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                              : 'bg-slate-800 text-slate-400'
                        "
                      >
                        {{ member.role }}
                      </span>
                    }
                  </td>
                  @if (canManage()) {
                    <td class="py-3.5 px-4 text-right">
                      @if (member.role !== 'owner' && member.id !== auth.user()?.id) {
                        <button
                          type="button"
                          (click)="memberToDelete.set({ id: member.id, name: member.name })"
                          class="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                          title="Remove from team"
                        >
                          <app-icon name="trash-2" iconClass="w-4 h-4" />
                        </button>
                      }
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- Invite Modal -->
      @if (isInviteOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div class="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div class="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 class="text-base font-bold text-slate-100 flex items-center gap-2">
                <app-icon name="user-plus" iconClass="w-4 h-4 text-sky-400" />
                Invite Team Member
              </h2>
              <button
                type="button"
                (click)="isInviteOpen.set(false)"
                class="text-slate-400 hover:text-slate-200"
              >
                <app-icon name="x" iconClass="w-4 h-4" />
              </button>
            </div>

            @if (error()) {
              <div class="p-2.5 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-lg">
                {{ error() }}
              </div>
            }

            @if (tempPassword()) {
              <div class="space-y-3 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300">
                <div class="font-bold flex items-center gap-1.5">
                  <app-icon name="check" iconClass="w-4 h-4 text-emerald-400" />
                  Invitation Generated Successfully!
                </div>
                <p>Provide this temporary password to your team member to sign in:</p>
                <div class="p-2 bg-slate-950 rounded font-mono text-white text-sm select-all">
                  {{ tempPassword() }}
                </div>
                <button
                  type="button"
                  (click)="isInviteOpen.set(false)"
                  class="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium text-xs mt-2"
                >
                  Done
                </button>
              </div>
            } @else {
              <form (ngSubmit)="handleInvite()" class="space-y-3">
                <div>
                  <label class="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    name="inviteName"
                    placeholder="Jane Doe"
                    [(ngModel)]="inviteName"
                    class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label class="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    name="inviteEmail"
                    placeholder="jane&#64;company.com"
                    [(ngModel)]="inviteEmail"
                    class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label class="block text-xs font-medium text-slate-300 mb-1">Role Permissions</label>
                  <select
                    name="inviteRole"
                    [(ngModel)]="inviteRole"
                    class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                  >
                    <option value="admin">Admin (Manage monitors, alerts, team)</option>
                    <option value="member">Member (Add & toggle monitors)</option>
                    <option value="viewer">Viewer (Read-only access)</option>
                  </select>
                </div>

                <div class="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    (click)="isInviteOpen.set(false)"
                    class="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    [disabled]="isSubmitting()"
                    class="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {{ isSubmitting() ? 'Inviting...' : 'Send Invitation' }}
                  </button>
                </div>
              </form>
            }
          </div>
        </div>
      }

      <app-confirm-modal
        [isOpen]="!!memberToDelete()"
        title="Remove Team Member?"
        message="Are you sure you want to remove this user from your team? They will immediately lose access to all monitors, incidents, and team data."
        [itemName]="memberToDelete()?.name"
        confirmText="Remove Member"
        [isLoading]="isDeletingMember()"
        (confirmed)="handleConfirmRemove()"
        (closed)="memberToDelete.set(null)"
      />
    </div>
  `,
})
export class TeamPageComponent implements OnInit {
  protected auth = inject(AuthService);
  private http = inject(HttpClient);
  private toast = inject(ToastService);

  readonly members = signal<User[]>([]);
  readonly isLoading = signal(true);
  readonly isInviteOpen = signal(false);

  inviteName = '';
  inviteEmail = '';
  inviteRole: UserRole = 'member';
  readonly tempPassword = signal<string | null>(null);
  readonly isSubmitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly memberToDelete = signal<{ id: string; name: string } | null>(null);
  readonly isDeletingMember = signal(false);

  readonly canManage = computed(() => {
    const role = this.auth.user()?.role;
    return role === 'owner' || role === 'admin';
  });

  ngOnInit(): void {
    this.fetchMembers();
  }

  openInvite(): void {
    this.isInviteOpen.set(true);
    this.tempPassword.set(null);
    this.error.set(null);
  }

  async fetchMembers(): Promise<void> {
    try {
      const res = await firstValueFrom(this.http.get<ApiResponse<User[]>>('/api/team'));
      this.members.set(res.data);
    } catch (err) {
      console.error('Failed to load team members:', err);
    } finally {
      this.isLoading.set(false);
    }
  }

  async handleInvite(): Promise<void> {
    this.isSubmitting.set(true);
    this.error.set(null);
    this.tempPassword.set(null);

    const toastId = this.toast.loading('Sending invitation...');
    try {
      const res = await firstValueFrom(
        this.http.post<ApiResponse<{ temporaryPassword: string }>>('/api/team/invite', {
          name: this.inviteName,
          email: this.inviteEmail,
          role: this.inviteRole,
        })
      );
      this.tempPassword.set(res.data.temporaryPassword);
      this.inviteName = '';
      this.inviteEmail = '';
      this.toast.success('Invitation generated!', { id: toastId });
      await this.fetchMembers();
    } catch (err) {
      const errMsg = extractErrorMessage(err, 'Failed to invite member');
      this.error.set(errMsg);
      this.toast.error(errMsg, { id: toastId });
    } finally {
      this.isSubmitting.set(false);
    }
  }

  async handleRoleChange(targetId: string, newRole: UserRole): Promise<void> {
    const toastId = this.toast.loading('Updating role...');
    try {
      await firstValueFrom(this.http.patch(`/api/team/${targetId}/role`, { role: newRole }));
      this.toast.success(`Role updated to ${newRole}`, { id: toastId });
      await this.fetchMembers();
    } catch (err) {
      this.toast.error(`Failed to change role: ${extractErrorMessage(err)}`, { id: toastId });
    }
  }

  async handleConfirmRemove(): Promise<void> {
    const target = this.memberToDelete();
    if (!target) return;
    this.isDeletingMember.set(true);
    const toastId = this.toast.loading(`Removing ${target.name}...`);
    try {
      await firstValueFrom(this.http.delete(`/api/team/${target.id}`));
      this.toast.success('Team member removed', { id: toastId });
      this.memberToDelete.set(null);
      await this.fetchMembers();
    } catch (err) {
      this.toast.error(`Failed to remove: ${extractErrorMessage(err)}`, { id: toastId });
    } finally {
      this.isDeletingMember.set(false);
    }
  }
}
