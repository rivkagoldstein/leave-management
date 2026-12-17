using LeaveManagement.Api.Contracts;
using LeaveManagement.Api.Models;
using LeaveManagement.Api.Validation;
using Xunit;

namespace LeaveManagement.Tests;

public class CreateLeaveRequestValidatorTests
{
    private static readonly CreateLeaveRequest Valid =
        new(1, LeaveType.Vacation, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 3));

    private readonly CreateLeaveRequestValidator _validator = new();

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

    private void AssertFailsOn(CreateLeaveRequest request, string property)
    {
        var result = _validator.Validate(request);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == property);
    }
}
