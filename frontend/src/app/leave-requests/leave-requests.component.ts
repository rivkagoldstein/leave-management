import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { filter } from 'rxjs';

import { LeaveRequestsStore } from '../core/state/leave-requests.store';
import { LeaveRequest } from '../models';
import { LeaveRequestsTableComponent } from './leave-requests-table/leave-requests-table.component';
import { NewLeaveRequestDialogComponent } from './new-leave-request-dialog/new-leave-request-dialog.component';

const SNACKBAR_DURATION_MS = 4000;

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
      .subscribe((created) =>
        this.snackBar.open(`Leave request #${created.id} submitted`, undefined, { duration: SNACKBAR_DURATION_MS })
      );
  }

  protected approve(id: number): void {
    this.store.approve(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }
}
