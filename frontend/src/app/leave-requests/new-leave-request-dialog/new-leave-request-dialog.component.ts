import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { catchError, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';

import { EmployeesApi } from '../../core/api/employees.api';
import { AuthService } from '../../core/auth/auth.service';
import { LeaveRequestsStore } from '../../core/state/leave-requests.store';
import { EmployeeBalance, LEAVE_TYPE_LABELS, LeaveRequest, LeaveType } from '../../models';
import {
  MAX_DATE_ERROR,
  MAX_RANGE_DAYS_ERROR,
  MAX_REQUEST_DAYS,
  MIN_DATE_ERROR,
  earliestStartDate,
  latestEndDate,
  maxDateValidator,
  maxRangeDaysValidator,
  minDateValidator
} from '../../shared/dates/date-limits.validators';
import { DATE_RANGE_ERROR, dateRangeValidator } from '../../shared/dates/date-range.validator';
import { countDaysInclusive, formatIsoDate } from '../../shared/dates/date-utils';
import { serverErrorMessages } from '../../shared/http/server-error-messages';

const EMPLOYEES_LOAD_ERROR = 'Could not load employees. Please close the dialog and try again.';

interface BalanceQuery {
  employeeId: number;
  year: number;
}

@Component({
  selector: 'app-new-leave-request-dialog',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './new-leave-request-dialog.component.html',
  styleUrl: './new-leave-request-dialog.component.css'
})
export class NewLeaveRequestDialogComponent {
  private readonly store = inject(LeaveRequestsStore);
  private readonly employeesApi = inject(EmployeesApi);
  private readonly auth = inject(AuthService);
  private readonly dialogRef = inject<MatDialogRef<NewLeaveRequestDialogComponent, LeaveRequest>>(MatDialogRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;

  private readonly today = new Date();
  protected readonly minStartDate = earliestStartDate(this.today);
  protected readonly maxEndDate = latestEndDate(this.today);
  protected readonly maxRequestDays = MAX_REQUEST_DAYS;

  protected readonly form = this.fb.group(
    {
      employeeId: this.requiredControl<number>(),
      type: this.requiredControl<LeaveType>(),
      startDate: this.requiredControl<Date>(minDateValidator(this.minStartDate)),
      endDate: this.requiredControl<Date>(maxDateValidator(this.maxEndDate))
    },
    {
      validators: [
        dateRangeValidator('startDate', 'endDate'),
        maxRangeDaysValidator('startDate', 'endDate', MAX_REQUEST_DAYS)
      ]
    }
  );

  protected readonly leaveTypes = Object.values(LeaveType).filter((value): value is LeaveType => typeof value === 'number');
  protected readonly typeLabels = LEAVE_TYPE_LABELS;
  protected readonly dateRangeError = DATE_RANGE_ERROR;
  protected readonly maxRangeDaysError = MAX_RANGE_DAYS_ERROR;
  protected readonly minDateError = MIN_DATE_ERROR;
  protected readonly maxDateError = MAX_DATE_ERROR;

  protected readonly saving = signal(false);
  protected readonly serverErrors = signal<string[]>([]);

  protected readonly employees = toSignal(
    this.employeesApi.getAll().pipe(
      catchError(() => {
        this.serverErrors.set([EMPLOYEES_LOAD_ERROR]);
        return of([]);
      })
    ),
    { initialValue: [] }
  );

  private readonly formValue = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue()
  });

  protected readonly dayCount = computed(() => {
    const { startDate, endDate } = this.formValue();
    return startDate && endDate ? countDaysInclusive(startDate, endDate) : null;
  });

  protected readonly balance = toSignal(
    this.form.valueChanges.pipe(
      startWith(null),
      map(() => this.balanceQuery()),
      distinctUntilChanged((a, b) => a?.employeeId === b?.employeeId && a?.year === b?.year),
      switchMap((query) =>
        query
          ? this.employeesApi.getBalance(query.employeeId, query.year).pipe(catchError(() => of(null)))
          : of(null)
      )
    ),
    { initialValue: null as EmployeeBalance | null }
  );

  constructor() {
    // Employees may only request leave for themselves (the server enforces it too), so the choice is fixed.
    const user = this.auth.currentUser();
    if (user !== null && !this.auth.isManager()) {
      this.form.controls.employeeId.setValue(user.employeeId);
      this.form.controls.employeeId.disable();
    }
  }

  protected submit(): void {
    const { employeeId, type, startDate, endDate } = this.form.getRawValue();
    if (this.form.invalid || employeeId === null || type === null || startDate === null || endDate === null) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.serverErrors.set([]);
    this.store
      .create({ employeeId, type, startDate: formatIsoDate(startDate), endDate: formatIsoDate(endDate) })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => this.dialogRef.close(created),
        error: (error: unknown) => {
          this.serverErrors.set(serverErrorMessages(error));
          this.saving.set(false);
        }
      });
  }

  /** The balance line is only relevant for vacation; other types don't consume the quota. */
  private balanceQuery(): BalanceQuery | null {
    const { employeeId, type, startDate } = this.form.getRawValue();
    if (employeeId === null || type !== LeaveType.Vacation) {
      return null;
    }
    return { employeeId, year: (startDate ?? new Date()).getFullYear() };
  }

  // Selects and datepickers start empty, so their value type has to include `null`.
  private requiredControl<T>(...validators: ValidatorFn[]) {
    return this.fb.control<T | null>(null, [Validators.required, ...validators]);
  }
}
