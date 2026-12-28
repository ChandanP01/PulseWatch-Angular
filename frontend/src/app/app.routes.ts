import { Routes } from '@angular/router';
import { authGuard, publicGuard } from './guards/auth.guard';
import { RootEntryComponent } from './pages/root-entry.component';
import { DashboardPageComponent } from './pages/dashboard-page.component';
import { MonitorDetailPageComponent } from './pages/monitor-detail-page.component';
import { IncidentsPageComponent } from './pages/incidents-page.component';
import { TeamPageComponent } from './pages/team-page.component';
import { AuditLogsPageComponent } from './pages/audit-logs-page.component';
import { SettingsPageComponent } from './pages/settings-page.component';
import { LoginPageComponent } from './pages/login-page.component';
import { RegisterPageComponent } from './pages/register-page.component';
import { AppLayoutComponent } from './components/layout/app-layout.component';

export const routes: Routes = [
  {
    path: '',
    component: RootEntryComponent,
    children: [
      { path: '', component: DashboardPageComponent },
      { path: 'monitors/:id', component: MonitorDetailPageComponent, canActivate: [authGuard] },
      { path: 'incidents', component: IncidentsPageComponent, canActivate: [authGuard] },
      { path: 'team', component: TeamPageComponent, canActivate: [authGuard] },
      { path: 'audit', component: AuditLogsPageComponent, canActivate: [authGuard] },
      { path: 'settings', component: SettingsPageComponent, canActivate: [authGuard] },
    ],
  },
  {
    path: 'login',
    component: LoginPageComponent,
    canActivate: [publicGuard],
  },
  {
    path: 'register',
    component: RegisterPageComponent,
    canActivate: [publicGuard],
  },
  {
    path: 'app',
    component: AppLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', component: DashboardPageComponent },
      { path: 'settings', component: SettingsPageComponent },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
