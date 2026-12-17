import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { HOME_PATH, LOGIN_PATH } from '../../app-paths';
import { AuthService } from './auth.service';

/** Lets only signed-in users through; everyone else goes to the login page. */
export const authGuard: CanActivateFn = () =>
  inject(AuthService).isLoggedIn() || inject(Router).createUrlTree([LOGIN_PATH]);

/** Keeps signed-in users off the login page. */
export const guestGuard: CanActivateFn = () =>
  !inject(AuthService).isLoggedIn() || inject(Router).createUrlTree([HOME_PATH]);
