namespace LeaveManagement.Api.Services;

public readonly record struct DateRange(DateOnly Start, DateOnly End)
{
    public int Days => End.DayNumber - Start.DayNumber + 1;

    public int DaysInYear(int year)
    {
        var from = Start > new DateOnly(year, 1, 1) ? Start : new DateOnly(year, 1, 1);
        var to = End < new DateOnly(year, 12, 31) ? End : new DateOnly(year, 12, 31);
        return Math.Max(0, to.DayNumber - from.DayNumber + 1);
    }
}

public static class LeaveBalance
{
    public static int ReservedDays(IEnumerable<DateRange> reserved, int year) =>
        reserved.Sum(r => r.DaysInYear(year));

    public static bool Exceeds(int annualQuota, IReadOnlyCollection<DateRange> reserved, DateRange requested)
    {
        for (var year = requested.Start.Year; year <= requested.End.Year; year++)
        {
            if (ReservedDays(reserved, year) + requested.DaysInYear(year) > annualQuota)
                return true;
        }
        return false;
    }
}
