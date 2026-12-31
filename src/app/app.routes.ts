import { Routes } from '@angular/router';
import { PageTitle } from './i18n/localized-title-strategy';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'live' satisfies PageTitle,
    loadComponent: () =>
      import('./features/live-monitor/live-monitor-page').then((m) => m.LiveMonitorPage),
  },
  {
    path: 'sesje',
    title: 'sessions' satisfies PageTitle,
    loadComponent: () => import('./features/sessions/sessions-page').then((m) => m.SessionsPage),
  },
  { path: '**', redirectTo: '' },
];
