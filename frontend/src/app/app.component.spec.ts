import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { LOGIN_PATH } from './app-paths';
import { AppComponent } from './app.component';
import { AuthService } from './core/auth/auth.service';
import { AuthUser, Role } from './models';

describe('AppComponent', () => {
  const currentUser = signal<AuthUser | null>(null);
  let auth: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    currentUser.set(null);
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['logout'], { currentUser });
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }]
    }).compileComponents();
  });

  function render(): HTMLElement {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('hides the user and logout button when signed out', () => {
    const element = render();

    expect(element.textContent).not.toContain('Logout');
  });

  it('shows the signed-in user and signs out to the login page', () => {
    currentUser.set({ employeeId: 3, name: 'Noa Bar', role: Role.Manager });
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    const element = render();

    expect(element.textContent).toContain('Noa Bar (Manager)');
    element.querySelector('button')?.click();

    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledOnceWith(LOGIN_PATH);
  });
});
