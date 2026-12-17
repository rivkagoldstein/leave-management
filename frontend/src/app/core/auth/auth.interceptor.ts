import { HttpErrorResponse, HttpInterceptorFn, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { LOGIN_PATH, SESSION_EXPIRED_PARAM } from '../../app-paths';
import { AuthService, LOGIN_URL } from './auth.service';

/** Exact prefix match, so a host like `.../api.attacker.com` can never receive the token. */
function isApiRequest(url: string): boolean {
  const base = environment.apiBaseUrl;
  return url === base || url.startsWith(`${base}/`);
}

/**
 * Attaches the bearer token to API calls only. A 401 from any API call except the
 * login itself means the session is gone: sign out and send the user to the login page.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isApiRequest(req.url)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();
  const authorized = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authorized).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.Unauthorized && req.url !== LOGIN_URL) {
        auth.logout();
        void router.navigate([LOGIN_PATH], { queryParams: { [SESSION_EXPIRED_PARAM]: true } });
      }
      return throwError(() => error);
    })
  );
};
