import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, catchError, filter, switchMap, take, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ApiResponse } from '../models/pulsewatch.models';

let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

function addToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  if (!token) return req;
  return req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const http = inject(HttpClient);

  const token = authService.getAccessToken();
  const authReq = addToken(req, token);

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !req.url.includes('/auth/login') &&
        !req.url.includes('/auth/refresh')
      ) {
        if (isRefreshing) {
          return refreshTokenSubject.pipe(
            filter((t): t is string => t !== null),
            take(1),
            switchMap((newToken) => next(addToken(req, newToken)))
          );
        }

        const refreshToken = authService.getRefreshToken();
        if (!refreshToken) {
          authService.logout(true);
          return throwError(() => error);
        }

        isRefreshing = true;
        refreshTokenSubject.next(null);

        return http
          .post<ApiResponse<{ accessToken: string; refreshToken?: string }>>('/api/auth/refresh', {
            refreshToken,
          })
          .pipe(
            switchMap((res) => {
              isRefreshing = false;
              const newAccessToken = res.data.accessToken;
              const newRefreshToken = res.data.refreshToken;
              authService.setTokens(newAccessToken, newRefreshToken);
              refreshTokenSubject.next(newAccessToken);
              return next(addToken(req, newAccessToken));
            }),
            catchError((refreshErr) => {
              isRefreshing = false;
              authService.logout(true);
              return throwError(() => refreshErr);
            })
          );
      }

      return throwError(() => error);
    })
  );
};
