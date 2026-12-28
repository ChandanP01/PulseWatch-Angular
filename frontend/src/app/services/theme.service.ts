import { Injectable, computed, signal } from '@angular/core';

export type ThemeMode = 'dark' | 'light';

const THEME_STORAGE_KEY = 'pulsewatch_theme';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  readonly theme = signal<ThemeMode>('dark');
  readonly isDark = computed(() => this.theme() === 'dark');

  constructor() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    const initial: ThemeMode = saved === 'light' || saved === 'dark' ? saved : 'dark';
    this.applyTheme(initial);
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  setTheme(mode: ThemeMode): void {
    this.applyTheme(mode);
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  }

  private applyTheme(mode: ThemeMode): void {
    this.theme.set(mode);
    const root = document.documentElement;
    if (mode === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  }
}
