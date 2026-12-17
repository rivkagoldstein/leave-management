import { countDaysInclusive, formatIsoDate } from './date-utils';

describe('formatIsoDate', () => {
  it('formats the local calendar day as yyyy-MM-dd with zero padding', () => {
    expect(formatIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('keeps the local day for a date just after local midnight', () => {
    expect(formatIsoDate(new Date(2026, 2, 1, 0, 30))).toBe('2026-03-01');
  });

  it('keeps the local day for a date just before local midnight', () => {
    expect(formatIsoDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});

describe('countDaysInclusive', () => {
  it('counts a single day as 1', () => {
    expect(countDaysInclusive(new Date(2026, 3, 10), new Date(2026, 3, 10))).toBe(1);
  });

  it('counts both ends of the range', () => {
    expect(countDaysInclusive(new Date(2026, 2, 1), new Date(2026, 2, 3))).toBe(3);
  });

  it('ignores the time of day', () => {
    expect(countDaysInclusive(new Date(2026, 2, 1, 23), new Date(2026, 2, 2, 1))).toBe(2);
  });

  it('spans month and year boundaries', () => {
    expect(countDaysInclusive(new Date(2026, 11, 30), new Date(2027, 0, 2))).toBe(4);
  });

  it('is not affected by daylight saving transitions', () => {
    expect(countDaysInclusive(new Date(2026, 2, 20), new Date(2026, 3, 5))).toBe(17);
  });

  it('returns a non-positive count when end is before start', () => {
    expect(countDaysInclusive(new Date(2026, 2, 3), new Date(2026, 2, 1))).toBe(-1);
  });
});
