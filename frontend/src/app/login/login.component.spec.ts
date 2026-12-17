import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Subject } from 'rxjs';

import { HOME_PATH, SESSION_EXPIRED_PARAM } from '../app-paths';
import { AuthService } from '../core/auth/auth.service';
import { AuthUser, Role } from '../models';
import { INVALID_CREDENTIALS_MESSAGE, LoginComponent, SESSION_EXPIRED_MESSAGE } from './login.component';

describe('LoginComponent', () => {
  const user: AuthUser = { employeeId: 1, name: 'Dana Levi', role: Role.Employee };

  let fixture: ComponentFixture<LoginComponent>;
  let auth: jasmine.SpyObj<AuthService>;
  let response: Subject<AuthUser>;
  let navigate: jasmine.Spy;

  function setup(queryParams: Record<string, string> = {}): void {
    response = new Subject<AuthUser>();
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['login']);
    auth.login.and.returnValue(response);
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        { provide: AuthService, useValue: auth },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(queryParams) } } }
      ]
    });
    navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
  }

  function fill(username: string, password: string): void {
    fixture.componentInstance['form'].setValue({ username, password });
  }

  function submit(): void {
    submitButton().click();
    fixture.detectChanges();
  }

  function submitButton(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button[type="submit"]');
  }

  function text(): string {
    return fixture.nativeElement.textContent;
  }

  it('does not call the server while a field is empty', () => {
    setup();
    fill('dana', '');

    submit();

    expect(auth.login).not.toHaveBeenCalled();
    expect(text()).toContain('Please enter your password.');
  });

  it('disables the button while signing in and goes home on success', () => {
    setup();
    fill('dana', 'Dana123!');

    submit();
    expect(auth.login).toHaveBeenCalledOnceWith({ username: 'dana', password: 'Dana123!' });
    expect(submitButton().disabled).toBeTrue();
    expect(submitButton().querySelector('mat-spinner')).not.toBeNull();

    response.next(user);
    expect(navigate).toHaveBeenCalledOnceWith(HOME_PATH);
  });

  it('shows the invalid credentials message inline on a 401 and re-enables the button', () => {
    setup();
    fill('dana', 'wrong');

    submit();
    response.error(new HttpErrorResponse({ status: HttpStatusCode.Unauthorized }));
    fixture.detectChanges();

    expect(text()).toContain(INVALID_CREDENTIALS_MESSAGE);
    expect(submitButton().disabled).toBeFalse();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('explains why the user was sent back after their session expired', () => {
    setup({ [SESSION_EXPIRED_PARAM]: 'true' });

    expect(text()).toContain(SESSION_EXPIRED_MESSAGE);
  });

  it('does not mention an expired session on a normal visit', () => {
    setup();

    expect(text()).not.toContain(SESSION_EXPIRED_MESSAGE);
  });
});
