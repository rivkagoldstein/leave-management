import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, Subject, map, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthUser, LoginRequest, LoginResponse, Role } from '../../models';

export const LOGIN_URL = `${environment.apiBaseUrl}/auth/login`;
export const SESSION_STORAGE_KEY = 'leave-management.session';

function isSession(value: unknown): value is LoginResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'accessToken' in value &&
    typeof value.accessToken === 'string' &&
    'expiresAt' in value &&
    typeof value.expiresAt === 'string' &&
    'user' in value &&
    typeof value.user === 'object' &&
    value.user !== null
  );
}

/** An unparseable expiry counts as expired, so a corrupted session is never trusted. */
function isExpired(session: LoginResponse): boolean {
  return !(Date.parse(session.expiresAt) > Date.now());
}

/**
 * Holds the signed-in user and their token. The session lives in sessionStorage
 * (not localStorage) so it does not outlive the browser tab.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly session = signal<LoginResponse | null>(this.restore());
  private readonly loggedOutSubject = new Subject<void>();

  readonly currentUser = computed<AuthUser | null>(() => this.session()?.user ?? null);
  readonly isManager = computed(() => this.currentUser()?.role === Role.Manager);
  /** Emits after every logout, so user-specific state can be dropped. */
  readonly loggedOut$ = this.loggedOutSubject.asObservable();

  login(credentials: LoginRequest): Observable<AuthUser> {
    return this.http.post<LoginResponse>(LOGIN_URL, credentials).pipe(
      tap((session) => {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
        this.session.set(session);
      }),
      map((session) => session.user)
    );
  }

  logout(): void {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    this.session.set(null);
    this.loggedOutSubject.next();
  }

  /** The bearer token, or null when there is no session. An expired session is cleared on the spot. */
  token(): string | null {
    const session = this.session();
    if (session === null) {
      return null;
    }
    if (isExpired(session)) {
      this.logout();
      return null;
    }
    return session.accessToken;
  }

  isLoggedIn(): boolean {
    return this.token() !== null;
  }

  private restore(): LoginResponse | null {
    const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (stored === null) {
      return null;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(stored);
    } catch {
      parsed = null;
    }
    if (isSession(parsed) && !isExpired(parsed)) {
      return parsed;
    }
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }
}
