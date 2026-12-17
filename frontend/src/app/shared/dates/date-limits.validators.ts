import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

import { countDaysInclusive } from './date-utils';

/** Mirrors the server's limits on a leave request's dates. */
export const MAX_REQUEST_DAYS = 365;

export const MIN_DATE_ERROR = 'minDate';
export const MAX_DATE_ERROR = 'maxDate';
export const MAX_RANGE_DAYS_ERROR = 'maxRangeDays';

/** Jan 1 of the year before `today`: the earliest start date the server accepts. */
export function earliestStartDate(today: Date): Date {
  return new Date(today.getFullYear() - 1, 0, 1);
}

/** Dec 31 of the year after `today`: the latest end date the server accepts. */
export function latestEndDate(today: Date): Date {
  return new Date(today.getFullYear() + 1, 11, 31);
}

/** Fails with `{ minDate: { min } }` when the date is on an earlier calendar day than `min`. */
export function minDateValidator(min: Date): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    return value instanceof Date && countDaysInclusive(min, value) < 1 ? { [MIN_DATE_ERROR]: { min } } : null;
  };
}

/** Fails with `{ maxDate: { max } }` when the date is on a later calendar day than `max`. */
export function maxDateValidator(max: Date): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    return value instanceof Date && countDaysInclusive(value, max) < 1 ? { [MAX_DATE_ERROR]: { max } } : null;
  };
}

/** Group-level: fails with `{ maxRangeDays: { max } }` when the inclusive range is longer than `maxDays`. */
export function maxRangeDaysValidator(startKey: string, endKey: string, maxDays: number): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const start: unknown = group.get(startKey)?.value;
    const end: unknown = group.get(endKey)?.value;
    if (!(start instanceof Date) || !(end instanceof Date)) {
      return null;
    }
    return countDaysInclusive(start, end) > maxDays ? { [MAX_RANGE_DAYS_ERROR]: { max: maxDays } } : null;
  };
}
