import { HttpClient, HttpStatusCode, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { environment } from '../../../environments/environment';
import { LOGIN_PATH, SESSION_EXPIRED_PARAM } from '../../app-paths';
import { authInterceptor } from './auth.interceptor';
import { AuthService, LOGIN_URL } from './auth.service';

describe('authInterceptor', () => {
  const apiUrl = `${environment.apiBaseUrl}/leave-requests`;

  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['token', 'logout']);
    auth.token.and.returnValue('token-123');
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    router.navigate.and.resolveTo(true);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router }
      ]
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  it('adds the bearer token to API requests', () => {
    http.get(apiUrl).subscribe();

    const req = controller.expectOne(apiUrl);
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-123');
    req.flush([]);
  });

  it('never sends the token to other hosts', () => {
    const foreignUrls = ['https://example.com/api/leave-requests', `${environment.apiBaseUrl}.attacker.com/steal`];
    foreignUrls.forEach((url) => http.get(url).subscribe());

    foreignUrls.forEach((url) => {
      const req = controller.expectOne(url);
      expect(req.request.headers.has('Authorization')).toBeFalse();
      req.flush({});
    });
    expect(auth.token).not.toHaveBeenCalled();
  });

  it('sends the request without a header when there is no valid token', () => {
    auth.token.and.returnValue(null);
    http.get(apiUrl).subscribe();

    const req = controller.expectOne(apiUrl);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush([]);
  });

  it('signs out and redirects to the login page on a 401', () => {
    let status: number | undefined;
    http.get(apiUrl).subscribe({ error: (e: { status: number }) => (status = e.status) });

    controller.expectOne(apiUrl).flush(null, { status: HttpStatusCode.Unauthorized, statusText: 'Unauthorized' });

    expect(status).toBe(HttpStatusCode.Unauthorized);
    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledOnceWith([LOGIN_PATH], { queryParams: { [SESSION_EXPIRED_PARAM]: true } });
  });

  it('leaves a 401 from the login call to the login page', () => {
    let status: number | undefined;
    http.post(LOGIN_URL, {}).subscribe({ error: (e: { status: number }) => (status = e.status) });

    controller.expectOne(LOGIN_URL).flush(null, { status: HttpStatusCode.Unauthorized, statusText: 'Unauthorized' });

    expect(status).toBe(HttpStatusCode.Unauthorized);
    expect(auth.logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('does not sign out on a 403', () => {
    http.post(`${apiUrl}/1/approve`, null).subscribe({ error: () => undefined });

    controller.expectOne(`${apiUrl}/1/approve`).flush(null, { status: HttpStatusCode.Forbidden, statusText: 'Forbidden' });

    expect(auth.logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
