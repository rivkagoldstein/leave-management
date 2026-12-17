using LeaveManagement.Api.Common;
using LeaveManagement.Api.Data;
using LeaveManagement.Api.Models;
using LeaveManagement.Api.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace LeaveManagement.Tests;

public class RejectLeaveRequestTests : IClassFixture<TestDatabase>
{
    private readonly TestDatabase _database;

    public RejectLeaveRequestTests(TestDatabase database)
    {
        _database = database;
    }

    [Fact]
    public async Task Reject_Pending_ReturnsRejectedRequestAndFreesBalance()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        var request = AddLeave(db, employee, LeaveStatus.Pending);
        var service = new LeaveRequestService(db);

        var result = await service.RejectAsync(TestCallers.Manager, request.Id, CancellationToken.None);

        Assert.Equal(LeaveStatus.Rejected, result.Value!.Status);
        var balance = await new EmployeeService(db, TimeProvider.System).GetBalanceAsync(TestCallers.Manager, employee.Id, 2026, CancellationToken.None);
        Assert.Equal(20, balance.Value!.RemainingDays);
    }

    [Fact]
    public async Task Reject_Unknown_ReturnsNotFound()
    {
        using var db = _database.NewDb();

        var result = await new LeaveRequestService(db).RejectAsync(TestCallers.Manager, 999, CancellationToken.None);

        Assert.Equal(ErrorType.NotFound, result.Error?.Type);
    }

    [Theory]
    [InlineData(LeaveStatus.Approved)]
    [InlineData(LeaveStatus.Rejected)]
    public async Task Reject_AlreadyDecided_ReturnsConflict(LeaveStatus status)
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        var request = AddLeave(db, employee, status);

        var result = await new LeaveRequestService(db).RejectAsync(TestCallers.Manager, request.Id, CancellationToken.None);

        Assert.Equal(ErrorType.Conflict, result.Error?.Type);
        Assert.Equal(status, await db.LeaveRequests.AsNoTracking().Where(r => r.Id == request.Id).Select(r => r.Status).SingleAsync());
    }

    private static Employee AddEmployee(LeaveDbContext db)
    {
        var employee = new Employee { Name = "Test Emp", AnnualQuota = 20 };
        db.Employees.Add(employee);
        db.SaveChanges();
        return employee;
    }

    private static LeaveRequest AddLeave(LeaveDbContext db, Employee employee, LeaveStatus status)
    {
        var request = new LeaveRequest
        {
            EmployeeId = employee.Id,
            Type = LeaveType.Vacation,
            StartDate = new DateOnly(2026, 3, 1),
            EndDate = new DateOnly(2026, 3, 5),
            Days = 5,
            Status = status
        };
        db.LeaveRequests.Add(request);
        db.SaveChanges();
        return request;
    }
}
