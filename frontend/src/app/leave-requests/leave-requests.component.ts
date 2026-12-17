import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { LeaveRequestsApi } from '../core/api/leave-requests.api';
import { LEAVE_STATUS_LABELS, LEAVE_TYPE_LABELS, LeaveRequest, LeaveStatus } from '../models';

@Component({
  selector: 'app-leave-requests',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './leave-requests.component.html',
  styleUrls: ['./leave-requests.component.css']
})
export class LeaveRequestsComponent implements OnInit {
  private readonly leaveRequestsApi = inject(LeaveRequestsApi);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly requests = signal<LeaveRequest[]>([]);
  protected readonly loading = signal(false);

  protected readonly typeLabels = LEAVE_TYPE_LABELS;
  protected readonly statusLabels = LEAVE_STATUS_LABELS;
  protected readonly LeaveStatus = LeaveStatus;

  ngOnInit(): void {
    this.load();
  }

  protected approve(id: number): void {
    this.leaveRequestsApi
      .approve(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load());
  }

  private load(): void {
    this.loading.set(true);
    this.leaveRequestsApi
      .getAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((requests) => {
        this.requests.set(requests);
        this.loading.set(false);
      });
  }
}
