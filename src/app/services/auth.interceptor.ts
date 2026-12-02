import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth';
import { TokenStorage } from './token-storage';

// Functional interceptor. It is registered in main.ts with withInterceptors([authInterceptor])
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const tokens = inject(TokenStorage);
  const authService = inject(AuthService);
  const router = inject(Router);

  // Public endpoints: no token is sent, and a 401 here is not an expired session
  // (wrong password, wrong code...)
  const publicRoutes = ['/captcha', '/login', '/verificar-mfa', '/registro', '/olvide-contrasena', '/restablecer-contrasena'];
  const isPublic = publicRoutes.some(route => req.url.includes(route));

  if (isPublic) {
    return next(req);
  }

  return from(tokens.get()).pipe(
    switchMap(token => {
      const authReq = token
        ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
        : req;

      return next(authReq).pipe(
        catchError(error => {
          // The token expired or was closed by an admin: clear the session and go to login
          if (error instanceof HttpErrorResponse && error.status === 401 && token) {
            return from(authService.removeToken()).pipe(
              switchMap(() => {
                router.navigate(['/login']);
                return throwError(() => error);
              })
            );
          }

          return throwError(() => error);
        })
      );
    })
  );
};
