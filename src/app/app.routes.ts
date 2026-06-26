import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { roleGuard } from './core/auth/role.guard';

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
        canActivate: [roleGuard('dashboard')],
        loadComponent: () =>
          import('./features/dashboard/home/dashboard-home').then((m) => m.DashboardHome),
      },
      {
        path: 'timesheet',
        canActivate: [roleGuard('timesheet')],
        loadComponent: () =>
          import('./features/dashboard/timesheet/timesheet').then((m) => m.Timesheet),
      },
      {
        path: 'employee-timesheet',
        canActivate: [roleGuard('employee-timesheet')],
        loadComponent: () =>
          import('./features/dashboard/employee-timesheet/employee-timesheet').then(
            (m) => m.EmployeeTimesheet,
          ),
      },
      {
        path: 'approval',
        canActivate: [roleGuard('approval')],
        loadComponent: () =>
          import('./features/dashboard/approval/approval').then((m) => m.Approval),
      },
      {
        path: 'liquidation',
        canActivate: [roleGuard('liquidation')],
        loadComponent: () =>
          import('./features/dashboard/liquidation/liquidation').then((m) => m.Liquidation),
      },
      {
        path: 'leave-credits',
        canActivate: [roleGuard('leave-credits')],
        loadComponent: () =>
          import('./features/dashboard/leave-credits/leave-credits').then(
            (m) => m.LeaveCredits,
          ),
      },
      {
        path: 'reports',
        canActivate: [roleGuard('reports')],
        loadComponent: () =>
          import('./features/dashboard/reports/reports').then((m) => m.Reports),
      },
      {
        path: 'manage-admin',
        canActivate: [roleGuard('manage-admin')],
        loadComponent: () =>
          import('./features/dashboard/manage-admin/manage-admin').then((m) => m.ManageAdmin),
      },
      {
        path: 'settings',
        canActivate: [roleGuard('settings')],
        loadComponent: () =>
          import('./features/dashboard/settings/settings').then((m) => m.Settings),
      },
      {
        path: 'change-password',
        canActivate: [roleGuard('change-password')],
        loadComponent: () =>
          import('./features/dashboard/change-password/change-password').then(
            (m) => m.ChangePassword,
          ),
      },
      {
        path: 'faq',
        canActivate: [roleGuard('faq')],
        loadComponent: () => import('./features/dashboard/faq/faq').then((m) => m.Faq),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
