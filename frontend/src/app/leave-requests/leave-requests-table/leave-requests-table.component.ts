import { DatePipe } from '@angular/common';
import { Component, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';

import { LEAVE_TYPE_LABELS, LeaveRequest, LeaveStatus } from '../../models';
import { TypedCellDefDirective } from '../../shared/table/typed-cell-def.directive';
import { LeaveStatusChipComponent } from '../leave-status-chip/leave-status-chip.component';

enum Decision {
  Approve,
  Reject
}

@Component({
  selector: 'app-leave-requests-table',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatProgressSpinnerModule, MatTableModule, TypedCellDefDirective, LeaveStatusChipComponent],
  templateUrl: './leave-requests-table.component.html',
  styleUrl: './leave-requests-table.component.css'
})
export class LeaveRequestsTableComponent {
  readonly requests = input.required<LeaveRequest[]>();
  /** Requests with an approve/reject call in flight: their buttons are disabled. */
  readonly pendingIds = input<ReadonlySet<number>>(new Set());
  readonly approve = output<number>();
  readonly reject = output<number>();

  protected readonly columns = ['id', 'employee', 'type', 'start', 'end', 'days', 'status', 'actions'];
  protected readonly typeLabels = LEAVE_TYPE_LABELS;
  protected readonly LeaveStatus = LeaveStatus;
  protected readonly Decision = Decision;

  // Which button was pressed per row, so only that one shows the spinner; only read while the row is pending.
  private readonly lastDecision = signal<ReadonlyMap<number, Decision>>(new Map());

  protected isSaving(id: number, decision: Decision): boolean {
    return this.pendingIds().has(id) && this.lastDecision().get(id) === decision;
  }

  protected decide(id: number, decision: Decision): void {
    this.lastDecision.update((decisions) => new Map(decisions).set(id, decision));
    if (decision === Decision.Approve) {
      this.approve.emit(id);
    } else {
      this.reject.emit(id);
    }
  }
}
