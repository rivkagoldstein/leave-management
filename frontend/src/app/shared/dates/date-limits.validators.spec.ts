import { FormControl, FormGroup } from '@angular/forms';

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
} from './date-limits.validators';

describe('date limits', () => {
  const today = new Date(2026, 11, 17, 15, 30);

  describe('earliestStartDate / latestEndDate', () => {
    it('allows from Jan 1 of the previous year', () => {
      expect(earliestStartDate(today)).toEqual(new Date(2025, 0, 1));
    });

    it('allows up to Dec 31 of the next year', () => {
      expect(latestEndDate(today)).toEqual(new Date(2027, 11, 31));
    });
  });

  describe('minDateValidator', () => {
    const min = new Date(2025, 0, 1);
    const validate = (value: Date | null) => minDateValidator(min)(new FormControl<Date | null>(value));

    it('accepts the minimum day itself, whatever the time', () => {
      expect(validate(new Date(2025, 0, 1, 0, 0))).toBeNull();
      expect(validate(new Date(2025, 0, 1, 23, 59))).toBeNull();
    });

    it('accepts a past date within the limit', () => {
      expect(validate(new Date(2025, 5, 1))).toBeNull();
    });

    it('rejects the day before the minimum', () => {
      expect(validate(new Date(2024, 11, 31, 23, 59))).toEqual({ [MIN_DATE_ERROR]: { min } });
    });

    it('leaves an empty value to required', () => {
      expect(validate(null)).toBeNull();
    });
  });

  describe('maxDateValidator', () => {
    const max = new Date(2027, 11, 31);
    const validate = (value: Date | null) => maxDateValidator(max)(new FormControl<Date | null>(value));

    it('accepts the maximum day itself, whatever the time', () => {
      expect(validate(new Date(2027, 11, 31, 23, 59))).toBeNull();
    });

    it('rejects the day after the maximum', () => {
      expect(validate(new Date(2028, 0, 1))).toEqual({ [MAX_DATE_ERROR]: { max } });
    });

    it('leaves an empty value to required', () => {
      expect(validate(null)).toBeNull();
    });
  });

  describe('maxRangeDaysValidator', () => {
    function buildGroup(start: Date | null, end: Date | null): FormGroup {
      return new FormGroup(
        {
          start: new FormControl<Date | null>(start),
          end: new FormControl<Date | null>(end)
        },
        { validators: maxRangeDaysValidator('start', 'end', MAX_REQUEST_DAYS) }
      );
    }

    it('accepts exactly the maximum number of days', () => {
      expect(buildGroup(new Date(2026, 0, 1), new Date(2026, 11, 31)).errors).toBeNull();
    });

    it('rejects one day more than the maximum', () => {
      expect(buildGroup(new Date(2026, 0, 1), new Date(2027, 0, 1)).errors).toEqual({
        [MAX_RANGE_DAYS_ERROR]: { max: MAX_REQUEST_DAYS }
      });
    });

    it('ignores the range while a date is missing', () => {
      expect(buildGroup(null, new Date(2027, 0, 1)).errors).toBeNull();
    });
  });
});
