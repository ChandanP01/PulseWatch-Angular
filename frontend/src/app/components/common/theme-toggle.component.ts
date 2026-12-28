import { Component, Input, inject } from '@angular/core';
import { ThemeService } from '../../services/theme.service';
import { AppIconComponent } from './app-icon.component';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <button
      type="button"
      (click)="themeService.toggleTheme()"
      [title]="themeService.isDark() ? 'Switch to Light Theme' : 'Switch to Dark Theme'"
      class="inline-flex items-center gap-1.5 p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition-colors"
      [class.px-2.5]="showLabel"
    >
      @if (themeService.isDark()) {
        <app-icon name="sun" iconClass="w-4 h-4 text-amber-400" />
        @if (showLabel) {
          <span class="text-xs font-medium text-slate-300">Light</span>
        }
      } @else {
        <app-icon name="moon" iconClass="w-4 h-4 text-indigo-500" />
        @if (showLabel) {
          <span class="text-xs font-medium text-slate-700">Dark</span>
        }
      }
    </button>
  `,
})
export class ThemeToggleComponent {
  protected themeService = inject(ThemeService);
  @Input() showLabel = false;
}
