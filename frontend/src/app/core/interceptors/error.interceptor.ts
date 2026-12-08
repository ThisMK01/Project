import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

function extractErrorMessage(error: HttpErrorResponse): string {
  if (error.error) {
    if (typeof error.error === 'string') {
      return error.error;
    }
    if (error.error.detail) {
      return error.error.detail;
    }
    if (typeof error.error === 'object') {
      const firstKey = Object.keys(error.error)[0];
      const val = error.error[firstKey];
      return Array.isArray(val) ? val[0] : String(val);
    }
  }
  return error.message || 'An unexpected error occurred. Please try again.';
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isAuthEndpoint =
        req.url.includes('/auth/token/') || req.url.includes('/auth/token/refresh/');

      if (error.status === 401 && !isAuthEndpoint && authService.getRefreshToken()) {
        return authService.refreshToken().pipe(
          switchMap((newToken) =>
            next(req.clone({ setHeaders: { Authorization: `Bearer ${newToken}` } }))
          ),
          catchError((refreshErr) => {
            authService.logout();
            const message =
              refreshErr instanceof HttpErrorResponse
                ? extractErrorMessage(refreshErr)
                : 'Session expired. Please sign in again.';
            return throwError(() => new Error(message));
          })
        );
      }

      if (error.status === 401 && !req.url.includes('/auth/token/')) {
        authService.logout();
      }

      return throwError(() => new Error(extractErrorMessage(error)));
    })
  );
};
