const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Formats a date as 'yyyy-MM-dd' using its local calendar day.
 * `toISOString()` would convert to UTC first and shift the day in timezones east of UTC.
 */
export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Inclusive number of calendar days between two dates; negative when end is before start. */
export function countDaysInclusive(start: Date, end: Date): number {
  // UTC midnights of the local calendar days, so DST changes don't produce fractional days.
  const startDay = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.round((endDay - startDay) / MS_PER_DAY) + 1;
}
