import { Component, computed, input } from '@angular/core';
import { MatChipsModule } from '@angular/material/chips';

import { LEAVE_STATUS_LABELS, LeaveStatus } from '../../models';

const STATUS_CLASSES: Record<LeaveStatus, string> = {
  [LeaveStatus.Pending]: 'pending',
  [LeaveStatus.Approved]: 'approved',
  [LeaveStatus.Rejected]: 'rejected'
};

@Component({
  selector: 'app-leave-status-chip',
  standalone: true,
  imports: [MatChipsModule],
  template: `<mat-chip [class]="statusClass()">{{ label() }}</mat-chip>`,
  styles: `
    .approved {
      --mdc-chip-elevated-container-color: #2e7d32;
      --mdc-chip-label-text-color: #fff;
    }
    .rejected {
      --mdc-chip-elevated-container-color: #c62828;
      --mdc-chip-label-text-color: #fff;
    }
  `
})
export class LeaveStatusChipComponent {
  readonly status = input.required<LeaveStatus>();

  protected readonly label = computed(() => LEAVE_STATUS_LABELS[this.status()]);
  protected readonly statusClass = computed(() => STATUS_CLASSES[this.status()]);
}
