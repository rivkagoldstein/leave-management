using LeaveManagement.Api.Common;
using LeaveManagement.Api.Data;
using LeaveManagement.Api.Models;
using LeaveManagement.Api.Services;
using Xunit;

namespace LeaveManagement.Tests;

public class EmployeeServiceTests : IClassFixture<TestDatabase>
{
    private readonly TestDatabase _database;

    public EmployeeServiceTests(TestDatabase database)
    {
        _database = database;
    }

    [Fact]
    public async Task GetBalance_CountsApprovedAndPendingVacationOnly()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 6), new DateOnly(2026, 1, 10), LeaveStatus.Approved);
        AddLeave(db, employee, new DateOnly(2026, 2, 1), new DateOnly(2026, 2, 3), LeaveStatus.Pending);
        AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 9), LeaveStatus.Rejected);
        AddLeave(db, employee, new DateOnly(2026, 4, 1), new DateOnly(2026, 4, 9), LeaveStatus.Approved, LeaveType.Sick);

        var result = await Service(db).GetBalanceAsync(TestCallers.Manager, employee.Id, 2026, CancellationToken.None);

        Assert.Equal(new(employee.Id, 2026, 20, 8, 12), result.Value);
    }

    [Fact]
    public async Task GetBalance_CrossYearRequest_CountsOnlyDaysInRequestedYear()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 12, 30), new DateOnly(2027, 1, 10), LeaveStatus.Approved);

        var service = Service(db);
        var in2026 = await service.GetBalanceAsync(TestCallers.Manager, employee.Id, 2026, CancellationToken.None);
        var in2027 = await service.GetBalanceAsync(TestCallers.Manager, employee.Id, 2027, CancellationToken.None);

        Assert.Equal(2, in2026.Value!.ReservedDays);
        Assert.Equal(10, in2027.Value!.ReservedDays);
        Assert.Equal(10, in2027.Value.RemainingDays);
    }

    [Fact]
    public async Task GetBalance_WithoutYear_UsesCurrentYear()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2027, 5, 1), new DateOnly(2027, 5, 2), LeaveStatus.Approved);

        var result = await Service(db, new DateTimeOffset(2027, 6, 1, 12, 0, 0, TimeSpan.Zero))
            .GetBalanceAsync(TestCallers.Manager, employee.Id, null, CancellationToken.None);

        Assert.Equal(2027, result.Value!.Year);
        Assert.Equal(18, result.Value.RemainingDays);
    }

    [Fact]
    public async Task GetBalance_UnknownEmployee_ReturnsNotFound()
    {
        using var db = _database.NewDb();

        var result = await Service(db).GetBalanceAsync(TestCallers.Manager, 999, 2026, CancellationToken.None);

        Assert.Equal(ErrorType.NotFound, result.Error?.Type);
    }

    [Fact]
    public async Task GetBalance_YearOutOfRange_ReturnsValidationError()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);

        var result = await Service(db).GetBalanceAsync(TestCallers.Manager, employee.Id, 0, CancellationToken.None);

        Assert.Equal(ErrorType.Validation, result.Error?.Type);
    }

    private static EmployeeService Service(LeaveDbContext db, DateTimeOffset? now = null) =>
        new(db, new FixedTimeProvider(now ?? new DateTimeOffset(2026, 6, 1, 12, 0, 0, TimeSpan.Zero)));

    private static Employee AddEmployee(LeaveDbContext db)
    {
        var employee = new Employee { Name = "Test Emp", AnnualQuota = 20 };
        db.Employees.Add(employee);
        db.SaveChanges();
        return employee;
    }

    private static void AddLeave(
        LeaveDbContext db, Employee employee, DateOnly start, DateOnly end, LeaveStatus status,
        LeaveType type = LeaveType.Vacation)
    {
        db.LeaveRequests.Add(new LeaveRequest
        {
            EmployeeId = employee.Id,
            Type = type,
            StartDate = start,
            EndDate = end,
            Days = end.DayNumber - start.DayNumber + 1,
            Status = status
        });
        db.SaveChanges();
    }

    private sealed class FixedTimeProvider(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
        public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;
    }
}
