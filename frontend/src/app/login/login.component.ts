import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';

import { HOME_PATH, SESSION_EXPIRED_PARAM } from '../app-paths';
import { AuthService } from '../core/auth/auth.service';
import { Role } from '../models';
import { serverErrorMessages } from '../shared/http/server-error-messages';

export const INVALID_CREDENTIALS_MESSAGE = 'Invalid username or password.';
export const SESSION_EXPIRED_MESSAGE = 'Your session expired, please sign in again.';

interface DemoUser {
  username: string;
  password: string;
  role: Role;
}

const DEMO_USERS: readonly DemoUser[] = [
  { username: 'dana', password: 'Dana123!', role: Role.Employee },
  { username: 'yossi', password: 'Yossi123!', role: Role.Employee },
  { username: 'noa', password: 'Noa123!', role: Role.Manager }
];

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatProgressSpinnerModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required]
  });

  protected readonly signingIn = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly sessionExpired = inject(ActivatedRoute).snapshot.queryParamMap.has(SESSION_EXPIRED_PARAM);
  protected readonly sessionExpiredMessage = SESSION_EXPIRED_MESSAGE;
  protected readonly demoUsers = DEMO_USERS;

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.signingIn.set(true);
    this.errorMessage.set(null);
    this.auth
      .login(this.form.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => void this.router.navigateByUrl(HOME_PATH),
        error: (error: unknown) => {
          this.errorMessage.set(this.loginErrorMessage(error));
          this.signingIn.set(false);
        }
      });
  }

  private loginErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.Unauthorized) {
      return INVALID_CREDENTIALS_MESSAGE;
    }
    return serverErrorMessages(error).join(' ');
  }
}
