import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.token();

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  const isLoginRequest = req.url.endsWith('/login');

  return next(authReq).pipe(
    catchError((error: unknown) => {
      // xbin-api returns 401 for a missing/malformed token, and 408 ("Session Expired")
      // for a token that parsed fine but is past its exp claim — see XbinJwtFilter / XbinEntryPointHandler.
      const isSessionExpired =
        error instanceof HttpErrorResponse && (error.status === 401 || error.status === 408);

      if (!isLoginRequest && isSessionExpired) {
        authService.logout();
        router.navigateByUrl('/login');
      }
      return throwError(() => error);
    }),
  );
};
