import { HttpStatusCode, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import { environment } from '../../../environments/environment';
import { LeaveRequestsStore } from '../../core/state/leave-requests.store';
import { EmployeeBalance, LeaveRequest, LeaveStatus, LeaveType, ProblemDetails } from '../../models';
import { NewLeaveRequestDialogComponent } from './new-leave-request-dialog.component';

describe('NewLeaveRequestDialogComponent', () => {
  const leaveRequestsUrl = `${environment.apiBaseUrl}/leave-requests`;
  const employeesUrl = `${environment.apiBaseUrl}/employees`;
  const created: LeaveRequest = {
    id: 5,
    employeeId: 7,
    employeeName: 'Dana Levi',
    type: LeaveType.Vacation,
    startDate: '2026-03-01',
    endDate: '2026-03-03',
    days: 3,
    status: LeaveStatus.Pending
  };

  let fixture: ComponentFixture<NewLeaveRequestDialogComponent>;
  let http: HttpTestingController;
  let dialogRef: jasmine.SpyObj<MatDialogRef<NewLeaveRequestDialogComponent, LeaveRequest>>;

  beforeEach(() => {
    dialogRef = jasmine.createSpyObj<MatDialogRef<NewLeaveRequestDialogComponent, LeaveRequest>>('MatDialogRef', ['close']);
    TestBed.configureTestingModule({
      imports: [NewLeaveRequestDialogComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: MatDialogRef, useValue: dialogRef }
      ]
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(NewLeaveRequestDialogComponent);
    fixture.detectChanges();
    http.expectOne(employeesUrl).flush([{ id: 7, name: 'Dana Levi', annualQuota: 20 }]);
  });

  afterEach(() => http.verify());

  function form() {
    return fixture.componentInstance['form'];
  }

  function fillValidForm(type = LeaveType.Sick): void {
    form().setValue({
      employeeId: 7,
      type,
      startDate: new Date(2026, 2, 1),
      endDate: new Date(2026, 2, 3)
    });
    fixture.detectChanges();
  }

  function submit(): void {
    fixture.nativeElement.querySelector('button[type="submit"]').click();
    fixture.detectChanges();
  }

  function text(): string {
    return fixture.nativeElement.textContent;
  }

  it('does not submit an empty form', () => {
    submit();

    http.expectNone(leaveRequestsUrl);
    expect(form().invalid).toBeTrue();
  });

  it('shows an error and does not submit when the start date is after the end date', () => {
    fillValidForm();
    form().controls.startDate.setValue(new Date(2026, 2, 5));
    fixture.detectChanges();

    submit();

    http.expectNone(leaveRequestsUrl);
    expect(text()).toContain('The start date must not be after the end date.');
  });

  it('shows the live day count', () => {
    fillValidForm();

    expect(text()).toContain('3 days');
  });

  it('posts local yyyy-MM-dd dates, adds the request to the store and closes', () => {
    const store = TestBed.inject(LeaveRequestsStore);
    fillValidForm();

    submit();
    const req = http.expectOne(leaveRequestsUrl);
    expect(req.request.body).toEqual({ employeeId: 7, type: LeaveType.Sick, startDate: '2026-03-01', endDate: '2026-03-03' });
    expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBeTrue();
    req.flush(created, { status: HttpStatusCode.Created, statusText: 'Created' });

    expect(dialogRef.close).toHaveBeenCalledOnceWith(created);
    expect(store.requests()).toEqual([created]);
  });

  it('keeps the dialog open and shows the detail of a 409 overlap error', () => {
    const problem: ProblemDetails = {
      title: 'Overlapping request',
      status: HttpStatusCode.Conflict,
      detail: 'Dana Levi already has a leave request overlapping these dates.'
    };
    fillValidForm();

    submit();
    http.expectOne(leaveRequestsUrl).flush(problem, { status: HttpStatusCode.Conflict, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(text()).toContain(problem.detail);
    expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBeFalse();
  });

  it('shows the remaining vacation balance for the start date year', () => {
    const balance: EmployeeBalance = { employeeId: 7, year: 2026, annualQuota: 20, reservedDays: 18, remainingDays: 2 };
    fillValidForm(LeaveType.Vacation);

    const req = http.expectOne((r) => r.url === `${employeesUrl}/7/balance`);
    expect(req.request.params.get('year')).toBe('2026');
    req.flush(balance);
    fixture.detectChanges();

    expect(text()).toContain('Remaining vacation days in 2026: 2 of 20');
  });

  it('does not fetch the balance for non-vacation leave', () => {
    fillValidForm(LeaveType.Unpaid);

    http.expectNone((r) => r.url.endsWith('/balance'));
  });
});
