using LeaveManagement.Api.Services;
using Xunit;

namespace LeaveManagement.Tests;

public class LeaveBalanceTests
{
    private static DateRange Range(int y1, int m1, int d1, int y2, int m2, int d2) =>
        new(new DateOnly(y1, m1, d1), new DateOnly(y2, m2, d2));

    [Fact]
    public void Days_CountsBothEndsInclusive()
    {
        Assert.Equal(1, Range(2026, 3, 1, 2026, 3, 1).Days);
        Assert.Equal(18, Range(2026, 1, 6, 2026, 1, 23).Days);
    }

    [Theory]
    [InlineData(2026, 2)]
    [InlineData(2027, 10)]
    [InlineData(2025, 0)]
    public void DaysInYear_SplitsCrossYearRange(int year, int expected)
    {
        Assert.Equal(expected, Range(2026, 12, 30, 2027, 1, 10).DaysInYear(year));
    }

    [Fact]
    public void Exceeds_FalseWhenRequestFillsRemainingDaysExactly()
    {
        var reserved = new[] { Range(2026, 1, 1, 2026, 1, 18) };

        Assert.False(LeaveBalance.Exceeds(20, reserved, Range(2026, 6, 1, 2026, 6, 2)));
    }

    [Fact]
    public void Exceeds_TrueWhenOneDayOverQuota()
    {
        var reserved = new[] { Range(2026, 1, 1, 2026, 1, 18) };

        Assert.True(LeaveBalance.Exceeds(20, reserved, Range(2026, 6, 1, 2026, 6, 3)));
    }

    [Fact]
    public void Exceeds_ChecksEachYearOfCrossYearRequestSeparately()
    {
        var reserved = new[] { Range(2027, 1, 1, 2027, 1, 15) };

        Assert.False(LeaveBalance.Exceeds(20, reserved, Range(2026, 12, 25, 2027, 1, 5)));
        Assert.True(LeaveBalance.Exceeds(20, reserved, Range(2026, 12, 25, 2027, 1, 6)));
    }
}
