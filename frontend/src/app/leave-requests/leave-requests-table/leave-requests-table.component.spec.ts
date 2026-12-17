import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LeaveRequest, LeaveStatus, LeaveType } from '../../models';
import { LeaveRequestsTableComponent } from './leave-requests-table.component';

describe('LeaveRequestsTableComponent', () => {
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

  let fixture: ComponentFixture<LeaveRequestsTableComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(LeaveRequestsTableComponent);
    fixture.componentRef.setInput('requests', [pending, otherPending]);
    fixture.detectChanges();
  });

  function rowButtons(rowIndex: number): HTMLButtonElement[] {
    const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('tr.mat-mdc-row'));
    return Array.from(rows[rowIndex].querySelectorAll('button'));
  }

  it('emits approve and reject with the request id', () => {
    const approved: number[] = [];
    const rejected: number[] = [];
    fixture.componentInstance.approve.subscribe((id) => approved.push(id));
    fixture.componentInstance.reject.subscribe((id) => rejected.push(id));

    const [approveButton, rejectButton] = rowButtons(0);
    approveButton.click();
    rejectButton.click();

    expect(approved).toEqual([pending.id]);
    expect(rejected).toEqual([pending.id]);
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
