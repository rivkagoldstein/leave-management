using LeaveManagement.Api.Contracts;
using LeaveManagement.Api.Models;
using LeaveManagement.Api.Validation;
using Xunit;

namespace LeaveManagement.Tests;

public class CreateLeaveRequestValidatorTests
{
    private static readonly CreateLeaveRequest Valid =
        new(1, LeaveType.Vacation, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 3));

    private readonly CreateLeaveRequestValidator _validator =
        new(new FixedTimeProvider(new DateTimeOffset(2026, 6, 1, 12, 0, 0, TimeSpan.Zero)));

    [Fact]
    public void ValidRequest_Passes()
    {
        Assert.True(_validator.Validate(Valid).IsValid);
    }

    [Fact]
    public void SingleDayRequest_Passes()
    {
        Assert.True(_validator.Validate(Valid with { EndDate = Valid.StartDate }).IsValid);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void NonPositiveEmployeeId_Fails(int employeeId)
    {
        AssertFailsOn(Valid with { EmployeeId = employeeId }, nameof(CreateLeaveRequest.EmployeeId));
    }

    [Fact]
    public void UndefinedLeaveType_Fails()
    {
        AssertFailsOn(Valid with { Type = (LeaveType)42 }, nameof(CreateLeaveRequest.Type));
    }

    [Fact]
    public void MissingStartDate_Fails()
    {
        AssertFailsOn(Valid with { StartDate = default }, nameof(CreateLeaveRequest.StartDate));
    }

    [Fact]
    public void MissingEndDate_Fails()
    {
        AssertFailsOn(Valid with { EndDate = default }, nameof(CreateLeaveRequest.EndDate));
    }

    [Fact]
    public void EndBeforeStart_Fails()
    {
        AssertFailsOn(Valid with { EndDate = new DateOnly(2026, 2, 28) }, nameof(CreateLeaveRequest.EndDate));
    }

    [Fact]
    public void PastDatesWithinPreviousYear_Pass()
    {
        Assert.True(_validator.Validate(Valid with { StartDate = new DateOnly(2025, 1, 1), EndDate = new DateOnly(2025, 1, 2) }).IsValid);
    }

    [Fact]
    public void StartBeforePreviousYear_Fails()
    {
        AssertFailsOn(Valid with { StartDate = new DateOnly(2024, 12, 31) }, nameof(CreateLeaveRequest.StartDate));
    }

    [Fact]
    public void EndAfterNextYear_Fails()
    {
        AssertFailsOn(Valid with { EndDate = new DateOnly(9999, 12, 31) }, nameof(CreateLeaveRequest.EndDate));
    }

    [Fact]
    public void EndOnLastDayOfNextYear_Passes()
    {
        Assert.True(_validator.Validate(Valid with { StartDate = new DateOnly(2027, 12, 1), EndDate = new DateOnly(2027, 12, 31) }).IsValid);
    }

    [Theory]
    [InlineData(365, true)]
    [InlineData(366, false)]
    public void LengthIsCappedAtMaxDays(int days, bool valid)
    {
        var start = new DateOnly(2026, 1, 1);
        var request = Valid with { StartDate = start, EndDate = start.AddDays(days - 1) };

        Assert.Equal(valid, _validator.Validate(request).IsValid);
    }

    private void AssertFailsOn(CreateLeaveRequest request, string property)
    {
        var result = _validator.Validate(request);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == property);
    }
}
