import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subscription, defer, finalize, tap } from 'rxjs';

import { CreateLeaveRequest, LeaveRequest } from '../../models';
import { LeaveRequestsApi } from '../api/leave-requests.api';
import { AuthService } from '../auth/auth.service';

const LOAD_ERROR_MESSAGE = 'Could not load leave requests. Please try again.';

@Injectable({ providedIn: 'root' })
export class LeaveRequestsStore {
  private readonly api = inject(LeaveRequestsApi);

  private readonly requestsState = signal<LeaveRequest[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);
  private readonly pendingIdsState = signal<ReadonlySet<number>>(new Set());
  private loadSubscription?: Subscription;

  readonly requests = this.requestsState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  /** Ids of requests with an approve/reject call in flight. */
  readonly pendingIds = this.pendingIdsState.asReadonly();

  constructor() {
    // The next user must never see the previous user's requests, not even for a moment.
    inject(AuthService)
      .loggedOut$.pipe(takeUntilDestroyed())
      .subscribe(() => this.reset());
  }

  load(): void {
    // Unsubscribe first: its finalize would otherwise switch the new load's spinner off.
    this.loadSubscription?.unsubscribe();
    this.loadingState.set(true);
    this.errorState.set(null);
    this.loadSubscription = this.api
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
    return this.decide(id, this.api.approve(id));
  }

  reject(id: number): Observable<LeaveRequest> {
    return this.decide(id, this.api.reject(id));
  }

  /** Marks the row pending for the call's lifetime and swaps in the server's version on success. */
  private decide(id: number, call: Observable<LeaveRequest>): Observable<LeaveRequest> {
    return defer(() => {
      this.setPending(id, true);
      return call.pipe(
        tap((updated) => this.replace(updated)),
        finalize(() => this.setPending(id, false))
      );
    });
  }

  private reset(): void {
    this.loadSubscription?.unsubscribe();
    this.requestsState.set([]);
    this.loadingState.set(false);
    this.errorState.set(null);
    this.pendingIdsState.set(new Set());
  }

  private setPending(id: number, pending: boolean): void {
    this.pendingIdsState.update((ids) => {
      const next = new Set(ids);
      if (pending) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }

  private replace(updated: LeaveRequest): void {
    this.requestsState.update((requests) =>
      requests.map((request) => (request.id === updated.id ? updated : request))
    );
  }
}
