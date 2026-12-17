import { HttpStatusCode, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthUser, LoginResponse, Role } from '../../models';
import { AuthService, LOGIN_URL, SESSION_STORAGE_KEY } from './auth.service';

describe('AuthService', () => {
  const ONE_HOUR_MS = 60 * 60 * 1000;
  const manager: AuthUser = { employeeId: 3, name: 'Noa Bar', role: Role.Manager };
  const employee: AuthUser = { employeeId: 1, name: 'Dana Levi', role: Role.Employee };

  let http: HttpTestingController;

  function session(user: AuthUser, expiresInMs = ONE_HOUR_MS): LoginResponse {
    return { accessToken: 'token-123', expiresAt: new Date(Date.now() + expiresInMs).toISOString(), user };
  }

  function createService(): AuthService {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  it('starts signed out when nothing is stored', () => {
    const auth = createService();

    expect(auth.currentUser()).toBeNull();
    expect(auth.token()).toBeNull();
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('login() posts the credentials and stores the session in sessionStorage', () => {
    const auth = createService();
    const response = session(manager);
    let user: AuthUser | undefined;

    auth.login({ username: 'noa', password: 'Noa123!' }).subscribe((u) => (user = u));
    const req = http.expectOne(LOGIN_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'noa', password: 'Noa123!' });
    req.flush(response);

    expect(user).toEqual(manager);
    expect(auth.currentUser()).toEqual(manager);
    expect(auth.isManager()).toBeTrue();
    expect(auth.token()).toBe(response.accessToken);
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBe(JSON.stringify(response));
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('login() leaves the session empty when the server rejects the credentials', () => {
    const auth = createService();

    auth.login({ username: 'noa', password: 'wrong' }).subscribe({ error: () => undefined });
    http.expectOne(LOGIN_URL).flush(null, { status: HttpStatusCode.Unauthorized, statusText: 'Unauthorized' });

    expect(auth.currentUser()).toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('is not a manager for an employee', () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session(employee)));
    const auth = createService();

    expect(auth.currentUser()).toEqual(employee);
    expect(auth.isManager()).toBeFalse();
  });

  it('logout() clears the session and notifies listeners', () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session(manager)));
    const auth = createService();
    let notified = false;
    auth.loggedOut$.subscribe(() => (notified = true));

    auth.logout();

    expect(auth.currentUser()).toBeNull();
    expect(auth.token()).toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(notified).toBeTrue();
  });

  it('drops an already expired session on startup', () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session(manager, -1000)));
    const auth = createService();

    expect(auth.currentUser()).toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('drops a corrupted stored session on startup', () => {
    sessionStorage.setItem(SESSION_STORAGE_KEY, '{not json');
    const auth = createService();

    expect(auth.currentUser()).toBeNull();
    expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('clears the session when the token expires while signed in', () => {
    jasmine.clock().install();
    try {
      const now = new Date(2026, 11, 17, 10, 0);
      jasmine.clock().mockDate(now);
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session(manager)));
      const auth = createService();
      expect(auth.token()).toBe('token-123');

      jasmine.clock().mockDate(new Date(now.getTime() + 2 * ONE_HOUR_MS));

      expect(auth.token()).toBeNull();
      expect(auth.currentUser()).toBeNull();
      expect(sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    } finally {
      jasmine.clock().uninstall();
    }
  });
});
