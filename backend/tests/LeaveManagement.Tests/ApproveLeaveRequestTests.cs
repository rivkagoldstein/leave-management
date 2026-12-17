using LeaveManagement.Api.Common;
using LeaveManagement.Api.Contracts;
using LeaveManagement.Api.Data;
using LeaveManagement.Api.Models;
using LeaveManagement.Api.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace LeaveManagement.Tests;

public class ApproveLeaveRequestTests : IClassFixture<TestDatabase>
{
    private readonly TestDatabase _database;

    public ApproveLeaveRequestTests(TestDatabase database)
    {
        _database = database;
    }

    [Fact]
    public async Task Approve_Pending_ReturnsApprovedRequest()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        var request = AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 3), LeaveStatus.Pending);

        var result = await new LeaveRequestService(db).ApproveAsync(TestCallers.Manager, request.Id, CancellationToken.None);

        Assert.Equal(LeaveStatus.Approved, result.Value!.Status);
        Assert.Equal(employee.Name, result.Value.EmployeeName);
        Assert.Equal(LeaveStatus.Approved, (await StatusInDb(db, request.Id)));
    }

    [Fact]
    public async Task Approve_Unknown_ReturnsNotFound()
    {
        using var db = _database.NewDb();

        var result = await new LeaveRequestService(db).ApproveAsync(TestCallers.Manager, 999, CancellationToken.None);

        Assert.Equal(ErrorType.NotFound, result.Error?.Type);
    }

    [Theory]
    [InlineData(LeaveStatus.Approved)]
    [InlineData(LeaveStatus.Rejected)]
    public async Task Approve_AlreadyDecided_ReturnsConflict(LeaveStatus status)
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        var request = AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 3), status);

        var result = await new LeaveRequestService(db).ApproveAsync(TestCallers.Manager, request.Id, CancellationToken.None);

        Assert.Equal(ErrorType.Conflict, result.Error?.Type);
        Assert.Equal(status, await StatusInDb(db, request.Id));
    }

    [Fact]
    public async Task Approve_RechecksBalanceWithoutCountingItself()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 1), new DateOnly(2026, 1, 18), LeaveStatus.Approved);
        var fits = AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 2), LeaveStatus.Pending);

        var result = await new LeaveRequestService(db).ApproveAsync(TestCallers.Manager, fits.Id, CancellationToken.None);

        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task Approve_WhenBalanceNoLongerCovers_ReturnsValidationError()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 1), new DateOnly(2026, 1, 18), LeaveStatus.Approved);
        var tooLong = AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 5), LeaveStatus.Pending);

        var result = await new LeaveRequestService(db).ApproveAsync(TestCallers.Manager, tooLong.Id, CancellationToken.None);

        Assert.Equal(ErrorType.Validation, result.Error?.Type);
        Assert.Equal(LeaveStatus.Pending, await StatusInDb(db, tooLong.Id));
    }

    [Fact]
    public async Task Decide_ByNonManager_ReturnsForbidden()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        var request = AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 3), LeaveStatus.Pending);

        var result = await new LeaveRequestService(db).ApproveAsync(TestCallers.Employee(employee.Id + 1), request.Id, CancellationToken.None);

        Assert.Equal(ErrorType.Forbidden, result.Error?.Type);
    }

    [Fact]
    public async Task Decide_OwnRequest_ReturnsForbiddenAndKeepsPending()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        var request = AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 3), LeaveStatus.Pending);

        var result = await new LeaveRequestService(db).ApproveAsync(new(employee.Id, true), request.Id, CancellationToken.None);

        Assert.Equal(ErrorType.Forbidden, result.Error?.Type);
        Assert.Equal(LeaveStatus.Pending, await StatusInDb(db, request.Id));
    }

    [PostgresFact]
    public async Task Approve_TwiceAtOnce_OnlyOneSucceeds()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        var request = AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 3), LeaveStatus.Pending);

        using var first = _database.OpenAnother();
        using var second = _database.OpenAnother();
        var results = await Task.WhenAll(
            new LeaveRequestService(first).ApproveAsync(TestCallers.Manager, request.Id, CancellationToken.None),
            new LeaveRequestService(second).ApproveAsync(TestCallers.Manager, request.Id, CancellationToken.None));

        Assert.Single(results, r => r.IsSuccess);
        Assert.Single(results, r => r.Error?.Type == ErrorType.Conflict);
    }

    [PostgresFact]
    public async Task Create_TwoAtOnceThatTogetherExceedBalance_OnlyOneSucceeds()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);

        using var first = _database.OpenAnother();
        using var second = _database.OpenAnother();
        var results = await Task.WhenAll(
            new LeaveRequestService(first).CreateAsync(TestCallers.Manager, 
                new CreateLeaveRequest(employee.Id, LeaveType.Vacation, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 12)),
                CancellationToken.None),
            new LeaveRequestService(second).CreateAsync(TestCallers.Manager, 
                new CreateLeaveRequest(employee.Id, LeaveType.Vacation, new DateOnly(2026, 4, 1), new DateOnly(2026, 4, 12)),
                CancellationToken.None));

        Assert.Single(results, r => r.IsSuccess);
        Assert.Single(results, r => r.Error?.Type == ErrorType.Validation);
        Assert.Equal(1, await db.LeaveRequests.CountAsync());
    }

    private static Task<LeaveStatus> StatusInDb(LeaveDbContext db, int id) =>
        db.LeaveRequests.AsNoTracking().Where(r => r.Id == id).Select(r => r.Status).SingleAsync();

    private static Employee AddEmployee(LeaveDbContext db)
    {
        var employee = new Employee { Name = "Test Emp", AnnualQuota = 20 };
        db.Employees.Add(employee);
        db.SaveChanges();
        return employee;
    }

    private static LeaveRequest AddLeave(
        LeaveDbContext db, Employee employee, DateOnly start, DateOnly end, LeaveStatus status)
    {
        var request = new LeaveRequest
        {
            EmployeeId = employee.Id,
            Type = LeaveType.Vacation,
            StartDate = start,
            EndDate = end,
            Days = end.DayNumber - start.DayNumber + 1,
            Status = status
        };
        db.LeaveRequests.Add(request);
        db.SaveChanges();
        return request;
    }
}
