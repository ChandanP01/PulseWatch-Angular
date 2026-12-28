import { Component, inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { AppLayoutComponent } from '../components/layout/app-layout.component';
import { LandingPageComponent } from './landing-page.component';
import { AppIconComponent } from '../components/common/app-icon.component';

@Component({
  selector: 'app-root-entry',
  standalone: true,
  imports: [AppLayoutComponent, LandingPageComponent, AppIconComponent],
  template: `
    @if (auth.isLoading()) {
      <div class="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        <app-icon name="refresh-cw" iconClass="w-6 h-6 animate-spin text-sky-400" />
      </div>
    } @else if (!auth.isAuthenticated()) {
      <app-landing-page />
    } @else {
      <app-layout />
    }
  `,
})
export class RootEntryComponent {
  protected auth = inject(AuthService);
}
