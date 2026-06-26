import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { defaultRouteForRole, isRoleAllowed, PageKey } from './role-access';

export function roleGuard(page: PageKey): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const role = authService.role();

    if (isRoleAllowed(page, role)) {
      return true;
    }

    return router.createUrlTree([defaultRouteForRole(role)]);
  };
}
