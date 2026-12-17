import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, filter } from 'rxjs';

import { AuthService } from '../core/auth/auth.service';
import { LeaveRequestsStore } from '../core/state/leave-requests.store';
import { LEAVE_STATUS_LABELS, LeaveRequest } from '../models';
import { decisionErrorMessage } from './decision-error-message';
import { LeaveRequestsTableComponent } from './leave-requests-table/leave-requests-table.component';
import { NewLeaveRequestDialogComponent } from './new-leave-request-dialog/new-leave-request-dialog.component';

const SNACKBAR_DURATION_MS = 4000;
const DISMISS_ACTION = 'Dismiss';

@Component({
  selector: 'app-leave-requests',
  standalone: true,
  imports: [MatButtonModule, MatProgressSpinnerModule, LeaveRequestsTableComponent],
  templateUrl: './leave-requests.component.html',
  styleUrl: './leave-requests.component.css'
})
export class LeaveRequestsComponent implements OnInit {
  private readonly store = inject(LeaveRequestsStore);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly requests = this.store.requests;
  protected readonly loading = this.store.loading;
  protected readonly error = this.store.error;
  protected readonly pendingIds = this.store.pendingIds;
  protected readonly currentUser = inject(AuthService).currentUser;

  constructor() {
    // Dialogs live outside the routed view; leaving the page (e.g. on sign-out) must not leave one open.
    this.destroyRef.onDestroy(() => this.dialog.closeAll());
  }

  ngOnInit(): void {
    this.reload();
  }

  protected reload(): void {
    this.store.load();
  }

  protected openNewRequestDialog(): void {
    this.dialog
      .open<NewLeaveRequestDialogComponent, void, LeaveRequest>(NewLeaveRequestDialogComponent)
      .afterClosed()
      .pipe(
        filter((created): created is LeaveRequest => created !== undefined),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((created) => this.notify(`Leave request #${created.id} submitted`));
  }

  protected approve(id: number): void {
    this.decide(this.store.approve(id));
  }

  protected reject(id: number): void {
    this.decide(this.store.reject(id));
  }

  private decide(decision: Observable<LeaveRequest>): void {
    decision.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) =>
        this.notify(`Leave request #${updated.id} ${LEAVE_STATUS_LABELS[updated.status].toLowerCase()}`),
      error: (error: unknown) =>
        this.snackBar.open(decisionErrorMessage(error), DISMISS_ACTION, { duration: SNACKBAR_DURATION_MS })
    });
  }

  private notify(message: string): void {
    this.snackBar.open(message, undefined, { duration: SNACKBAR_DURATION_MS });
  }
}
