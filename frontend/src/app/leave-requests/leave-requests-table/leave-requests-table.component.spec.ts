import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AuthUser, LeaveRequest, LeaveStatus, LeaveType, Role } from '../../models';
import { LeaveRequestsTableComponent } from './leave-requests-table.component';

describe('LeaveRequestsTableComponent', () => {
  const manager: AuthUser = { employeeId: 3, name: 'Noa Bar', role: Role.Manager };
  const employee: AuthUser = { employeeId: 7, name: 'Dana Levi', role: Role.Employee };
  const pending: LeaveRequest = {
    id: 1,
    employeeId: 7,
    employeeName: 'Dana Levi',
    type: LeaveType.Vacation,
    startDate: '2026-03-01',
    endDate: '2026-03-03',
    days: 3,
    status: LeaveStatus.Pending
  };
  const otherPending: LeaveRequest = { ...pending, id: 2 };
  const managersOwn: LeaveRequest = { ...pending, id: 3, employeeId: manager.employeeId, employeeName: manager.name };
  const approved: LeaveRequest = { ...pending, id: 4, status: LeaveStatus.Approved };

  let fixture: ComponentFixture<LeaveRequestsTableComponent>;

  function render(requests: LeaveRequest[], currentUser: AuthUser | null): void {
    fixture = TestBed.createComponent(LeaveRequestsTableComponent);
    fixture.componentRef.setInput('requests', requests);
    fixture.componentRef.setInput('currentUser', currentUser);
    fixture.detectChanges();
  }

  function rowButtons(rowIndex: number): HTMLButtonElement[] {
    const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('tr.mat-mdc-row'));
    return Array.from(rows[rowIndex].querySelectorAll('button'));
  }

  function allButtons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('button'));
  }

  describe('as a manager', () => {
    beforeEach(() => render([pending, otherPending], manager));

    it('emits approve and reject with the request id', () => {
      const approvedIds: number[] = [];
      const rejectedIds: number[] = [];
      fixture.componentInstance.approve.subscribe((id) => approvedIds.push(id));
      fixture.componentInstance.reject.subscribe((id) => rejectedIds.push(id));

      const [approveButton, rejectButton] = rowButtons(0);
      approveButton.click();
      rejectButton.click();

      expect(approvedIds).toEqual([pending.id]);
      expect(rejectedIds).toEqual([pending.id]);
    });

    it('shows the spinner only in the clicked button and disables only that row', () => {
      rowButtons(0)[0].click();
      fixture.componentRef.setInput('pendingIds', new Set([pending.id]));
      fixture.detectChanges();

      const [approveButton, rejectButton] = rowButtons(0);
      expect(approveButton.querySelector('mat-spinner')).not.toBeNull();
      expect(rejectButton.querySelector('mat-spinner')).toBeNull();
      expect(approveButton.disabled).toBeTrue();
      expect(rejectButton.disabled).toBeTrue();
      expect(rowButtons(1).every((button) => !button.disabled)).toBeTrue();
    });
  });

  it("does not let a manager decide on their own request", () => {
    render([managersOwn, pending], manager);

    expect(rowButtons(0).length).toBe(0);
    expect(rowButtons(1).length).toBe(2);
  });

  it('shows no buttons for requests that are no longer pending', () => {
    render([approved], manager);

    expect(rowButtons(0).length).toBe(0);
  });

  it('shows no approve/reject buttons to an employee', () => {
    render([pending, otherPending], employee);

    expect(allButtons().length).toBe(0);
  });

  it('shows no approve/reject buttons when nobody is signed in', () => {
    render([pending], null);

    expect(allButtons().length).toBe(0);
  });
});
