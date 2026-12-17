import { FormControl, FormGroup } from '@angular/forms';

import { DATE_RANGE_ERROR, dateRangeValidator } from './date-range.validator';

describe('dateRangeValidator', () => {
  function buildGroup(start: Date | null, end: Date | null): FormGroup {
    return new FormGroup(
      {
        start: new FormControl<Date | null>(start),
        end: new FormControl<Date | null>(end)
      },
      { validators: dateRangeValidator('start', 'end') }
    );
  }

  it('accepts a start date before the end date', () => {
    expect(buildGroup(new Date(2026, 2, 1), new Date(2026, 2, 3)).errors).toBeNull();
  });

  it('accepts the same start and end date', () => {
    expect(buildGroup(new Date(2026, 2, 1), new Date(2026, 2, 1)).errors).toBeNull();
  });

  it('accepts the same day regardless of the time of day', () => {
    expect(buildGroup(new Date(2026, 2, 1, 18), new Date(2026, 2, 1, 9)).errors).toBeNull();
  });

  it('rejects a start date after the end date', () => {
    expect(buildGroup(new Date(2026, 2, 4), new Date(2026, 2, 3)).errors).toEqual({ [DATE_RANGE_ERROR]: true });
  });

  it('ignores the range while a date is missing', () => {
    expect(buildGroup(null, new Date(2026, 2, 3)).errors).toBeNull();
    expect(buildGroup(new Date(2026, 2, 3), null).errors).toBeNull();
  });

  it('re-validates when a date changes', () => {
    const group = buildGroup(new Date(2026, 2, 1), new Date(2026, 2, 3));
    group.controls['end'].setValue(new Date(2026, 1, 28));
    expect(group.hasError(DATE_RANGE_ERROR)).toBeTrue();
  });
});
