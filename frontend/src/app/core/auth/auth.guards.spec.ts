import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { HOME_PATH, LOGIN_PATH } from '../../app-paths';
import { authGuard, guestGuard } from './auth.guards';
import { AuthService } from './auth.service';

describe('auth guards', () => {
  let auth: jasmine.SpyObj<AuthService>;

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['isLoggedIn']);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }]
    });
  });

  function run(guard: CanActivateFn): ReturnType<CanActivateFn> {
    return TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );
  }

  function serialize(result: ReturnType<CanActivateFn>): string {
    expect(result).toBeInstanceOf(UrlTree);
    return TestBed.inject(Router).serializeUrl(result as UrlTree);
  }

  describe('authGuard', () => {
    it('allows a signed-in user', () => {
      auth.isLoggedIn.and.returnValue(true);
      expect(run(authGuard)).toBeTrue();
    });

    it('redirects a signed-out user to the login page', () => {
      auth.isLoggedIn.and.returnValue(false);
      expect(serialize(run(authGuard))).toBe(LOGIN_PATH);
    });
  });

  describe('guestGuard', () => {
    it('allows a signed-out user', () => {
      auth.isLoggedIn.and.returnValue(false);
      expect(run(guestGuard)).toBeTrue();
    });

    it('sends a signed-in user to the home page', () => {
      auth.isLoggedIn.and.returnValue(true);
      expect(serialize(run(guestGuard))).toBe(HOME_PATH);
    });
  });
});
