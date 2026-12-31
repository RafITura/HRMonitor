import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'HRMonitor',
    loadComponent: () =>
      import('./features/live-monitor/live-monitor-page').then((m) => m.LiveMonitorPage),
  },
  {
    path: 'sesje',
    title: 'Zapisane sesje | HRMonitor',
    loadComponent: () => import('./features/sessions/sessions-page').then((m) => m.SessionsPage),
  },
  { path: '**', redirectTo: '' },
];
