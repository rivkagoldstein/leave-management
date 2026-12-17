import { Routes } from '@angular/router';

import { LOGIN_SEGMENT } from './app-paths';
import { authGuard, guestGuard } from './core/auth/auth.guards';
import { LeaveRequestsComponent } from './leave-requests/leave-requests.component';
import { LoginComponent } from './login/login.component';

export const routes: Routes = [
  { path: LOGIN_SEGMENT, component: LoginComponent, canActivate: [guestGuard], title: 'Sign in' },
  { path: '', component: LeaveRequestsComponent, canActivate: [authGuard], title: 'Leave Management' },
  { path: '**', redirectTo: '' }
];
