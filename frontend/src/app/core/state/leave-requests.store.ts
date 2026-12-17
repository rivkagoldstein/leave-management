import { Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';

import { CreateLeaveRequest, LeaveRequest } from '../../models';
import { LeaveRequestsApi } from '../api/leave-requests.api';

const LOAD_ERROR_MESSAGE = 'Could not load leave requests. Please try again.';

@Injectable({ providedIn: 'root' })
export class LeaveRequestsStore {
  private readonly api = inject(LeaveRequestsApi);

  private readonly requestsState = signal<LeaveRequest[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly requests = this.requestsState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();

  load(): void {
    this.loadingState.set(true);
    this.errorState.set(null);
    this.api
      .getAll()
      .pipe(finalize(() => this.loadingState.set(false)))
      .subscribe({
        next: (requests) => this.requestsState.set(requests),
        error: () => this.errorState.set(LOAD_ERROR_MESSAGE)
      });
  }

  /** Errors are left to the caller, which owns the form that shows them. */
  create(request: CreateLeaveRequest): Observable<LeaveRequest> {
    return this.api
      .create(request)
      .pipe(tap((created) => this.requestsState.update((requests) => [...requests, created])));
  }

  approve(id: number): Observable<LeaveRequest> {
    return this.api.approve(id).pipe(tap((updated) => this.replace(updated)));
  }

  private replace(updated: LeaveRequest): void {
    this.requestsState.update((requests) =>
      requests.map((request) => (request.id === updated.id ? updated : request))
    );
  }
}
