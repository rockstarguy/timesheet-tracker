import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  {
    path: 'login',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/layout/dashboard-layout').then((m) => m.DashboardLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/dashboard/home/dashboard-home').then((m) => m.DashboardHome),
      },
      {
        path: 'timesheet',
        loadComponent: () =>
          import('./features/dashboard/timesheet/timesheet').then((m) => m.Timesheet),
      },
      {
        path: 'approval',
        loadComponent: () =>
          import('./features/dashboard/approval/approval').then((m) => m.Approval),
      },
      {
        path: 'leave-credits',
        loadComponent: () =>
          import('./features/dashboard/leave-credits/leave-credits').then(
            (m) => m.LeaveCredits,
          ),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/dashboard/settings/settings').then((m) => m.Settings),
      },
      {
        path: 'change-password',
        loadComponent: () =>
          import('./features/dashboard/change-password/change-password').then(
            (m) => m.ChangePassword,
          ),
      },
      {
        path: 'faq',
        loadComponent: () => import('./features/dashboard/faq/faq').then((m) => m.Faq),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
