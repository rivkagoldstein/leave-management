export interface EmployeeBalance {
  employeeId: number;
  year: number;
  annualQuota: number;
  /** Approved plus pending vacation days in the year. */
  reservedDays: number;
  remainingDays: number;
}
