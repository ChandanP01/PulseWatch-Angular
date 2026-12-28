import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiResponse, Organization, User } from '../models/pulsewatch.models';

interface AuthPayload {
  user: User;
  organization: Organization;
  accessToken: string;
  refreshToken: string;
}

const ACCESS_TOKEN_KEY = 'pulsewatch_access_token';
const REFRESH_TOKEN_KEY = 'pulsewatch_refresh_token';
const USER_KEY = 'pulsewatch_user';
const ORG_KEY = 'pulsewatch_org';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly user = signal<User | null>(null);
  readonly organization = signal<Organization | null>(null);
  readonly isLoading = signal<boolean>(true);
  readonly isAuthenticated = computed(() => !!this.user());

  constructor() {
    this.restoreSession();
  }

  private restoreSession(): void {
    const savedUser = localStorage.getItem(USER_KEY);
    const savedOrg = localStorage.getItem(ORG_KEY);
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);

    if (savedUser && token) {
      try {
        this.user.set(JSON.parse(savedUser));
        if (savedOrg) {
          this.organization.set(JSON.parse(savedOrg));
        }
      } catch {
        localStorage.clear();
      }
    }
    this.isLoading.set(false);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  setTokens(accessToken: string, refreshToken?: string): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    }
  }

  async login(email: string, password: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.post<ApiResponse<AuthPayload>>('/api/auth/login', { email, password })
    );
    const { user, organization, accessToken, refreshToken } = res.data;
    this.persistAuth(user, organization, accessToken, refreshToken);
  }

  async register(name: string, email: string, password: string, orgName?: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.post<ApiResponse<AuthPayload>>('/api/auth/register', {
        name,
        email,
        password,
        orgName,
      })
    );
    const { user, organization, accessToken, refreshToken } = res.data;
    this.persistAuth(user, organization, accessToken, refreshToken);
  }

  updateUser(updated: Partial<User>): void {
    const current = this.user();
    if (!current) return;
    const nextUser = { ...current, ...updated };
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    this.user.set(nextUser);
  }

  async refreshUser(): Promise<void> {
    try {
      const res = await firstValueFrom(
        this.http.get<ApiResponse<{ user: User; organization: Organization }>>('/api/auth/me')
      );
      if (res?.data?.user) {
        this.user.set(res.data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
      }
      if (res?.data?.organization) {
        this.organization.set(res.data.organization);
        localStorage.setItem(ORG_KEY, JSON.stringify(res.data.organization));
      }
    } catch {
      // Ignore background refresh error
    }
  }

  logout(redirectToLogin = false): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(ORG_KEY);
    this.user.set(null);
    this.organization.set(null);
    if (redirectToLogin) {
      this.router.navigate(['/login']);
    }
  }

  private persistAuth(
    user: User,
    organization: Organization | null,
    accessToken: string,
    refreshToken: string
  ): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    if (organization) {
      localStorage.setItem(ORG_KEY, JSON.stringify(organization));
    }
    this.user.set(user);
    this.organization.set(organization);
  }
}
