import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'HRMonitor',
    loadComponent: () =>
      import('./features/live-monitor/live-monitor-page').then((m) => m.LiveMonitorPage),
  },
  { path: '**', redirectTo: '' },
];
