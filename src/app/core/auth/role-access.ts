import { Role } from '../models/auth.model';

export const ALL_ROLES: Role[] = ['USER', 'MANAGER', 'ADMIN', 'HR'];

export type PageKey =
  | 'dashboard'
  | 'timesheet'
  | 'employee-timesheet'
  | 'approval'
  | 'liquidation'
  | 'leave-credits'
  | 'reports'
  | 'manage-admin'
  | 'settings'
  | 'change-password'
  | 'faq';

export const PAGE_ROLES: Record<PageKey, Role[]> = {
  dashboard: ['USER'],
  timesheet: ALL_ROLES,
  'employee-timesheet': ['MANAGER'],
  approval: ['MANAGER'],
  liquidation: ['USER'],
  'leave-credits': ALL_ROLES,
  reports: ['ADMIN', 'HR'],
  'manage-admin': ['ADMIN', 'HR'],
  settings: ALL_ROLES,
  'change-password': ALL_ROLES,
  faq: ALL_ROLES,
};

export function isRoleAllowed(page: PageKey, role: Role | null): boolean {
  return !!role && PAGE_ROLES[page].includes(role);
}

export function defaultRouteForRole(role: Role | null): string {
  switch (role) {
    case 'USER':
      return '/dashboard';
    case 'MANAGER':
      return '/dashboard/approval';
    case 'ADMIN':
    case 'HR':
      return '/dashboard/reports';
    default:
      return '/login';
  }
}
