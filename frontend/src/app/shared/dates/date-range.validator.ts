import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

import { countDaysInclusive } from './date-utils';

export const DATE_RANGE_ERROR = 'dateRange';

/**
 * Group-level validator: fails with `{ dateRange: true }` when the start date is after the end date.
 * Missing dates are left to the controls' own `required` validators.
 */
export function dateRangeValidator(startKey: string, endKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const start: unknown = group.get(startKey)?.value;
    const end: unknown = group.get(endKey)?.value;
    if (!(start instanceof Date) || !(end instanceof Date)) {
      return null;
    }
    return countDaysInclusive(start, end) < 1 ? { [DATE_RANGE_ERROR]: true } : null;
  };
}
