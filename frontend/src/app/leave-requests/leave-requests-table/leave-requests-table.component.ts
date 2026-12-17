import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';

import { LEAVE_TYPE_LABELS, LeaveRequest, LeaveStatus } from '../../models';
import { TypedCellDefDirective } from '../../shared/table/typed-cell-def.directive';
import { LeaveStatusChipComponent } from '../leave-status-chip/leave-status-chip.component';

@Component({
  selector: 'app-leave-requests-table',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatTableModule, TypedCellDefDirective, LeaveStatusChipComponent],
  templateUrl: './leave-requests-table.component.html',
  styleUrl: './leave-requests-table.component.css'
})
export class LeaveRequestsTableComponent {
  readonly requests = input.required<LeaveRequest[]>();
  readonly approve = output<number>();

  protected readonly columns = ['id', 'employee', 'type', 'start', 'end', 'days', 'status', 'actions'];
  protected readonly typeLabels = LEAVE_TYPE_LABELS;
  protected readonly LeaveStatus = LeaveStatus;
}
