using LeaveManagement.Api.Common;
using LeaveManagement.Api.Contracts;
using LeaveManagement.Api.Data;
using LeaveManagement.Api.Models;
using LeaveManagement.Api.Services;
using Xunit;

namespace LeaveManagement.Tests;

public class LeaveRequestServiceTests : IClassFixture<TestDatabase>
{
    private const int AnnualQuota = 20;

    private readonly TestDatabase _database;

    public LeaveRequestServiceTests(TestDatabase database)
    {
        _database = database;
    }

    [Fact]
    public async Task Create_WithinQuota_ReturnsPendingRequest()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 3));

        Assert.True(result.IsSuccess);
        Assert.Equal(3, result.Value!.Days);
        Assert.Equal(LeaveStatus.Pending, result.Value.Status);
        Assert.Equal(employee.Name, result.Value.EmployeeName);
        Assert.Single(db.LeaveRequests);
    }

    [Fact]
    public async Task Create_UnknownEmployee_ReturnsNotFound()
    {
        using var db = _database.NewDb();

        var result = await new LeaveRequestService(db).CreateAsync(TestCallers.Manager, 
            new CreateLeaveRequest(999, LeaveType.Vacation, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 1)),
            CancellationToken.None);

        Assert.Equal(ErrorType.NotFound, result.Error?.Type);
    }

    [Fact]
    public async Task Create_WhenRequestExceedsRemainingBalance_ReturnsValidationError()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 6), new DateOnly(2026, 1, 23), LeaveStatus.Approved);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 5));

        Assert.Equal(ErrorType.Validation, result.Error?.Type);
        Assert.Single(db.LeaveRequests);
    }

    [Fact]
    public async Task Create_WhenRequestUsesExactlyRemainingBalance_Succeeds()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 6), new DateOnly(2026, 1, 23), LeaveStatus.Approved);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 2));

        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task Create_CountsPendingRequestsAgainstBalance()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 6), new DateOnly(2026, 1, 23), LeaveStatus.Pending);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 5));

        Assert.Equal(ErrorType.Validation, result.Error?.Type);
    }

    [Fact]
    public async Task Create_IgnoresRejectedRequests()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 6), new DateOnly(2026, 1, 23), LeaveStatus.Rejected);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 5));

        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task Create_IgnoresVacationFromPreviousYear()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2025, 6, 1), new DateOnly(2025, 6, 18), LeaveStatus.Approved);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 5));

        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task Create_IgnoresNonVacationLeave()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 6), new DateOnly(2026, 1, 23), LeaveStatus.Approved, LeaveType.Sick);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 5));

        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task Create_CrossYearRequest_CountsOnlyDaysWithinEachYear()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 6), new DateOnly(2026, 1, 23), LeaveStatus.Approved);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 12, 30), new DateOnly(2027, 1, 10));

        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task Create_CrossYearRequest_WhenFirstYearPortionExceedsBalance_ReturnsValidationError()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 6), new DateOnly(2026, 1, 23), LeaveStatus.Approved);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 12, 29), new DateOnly(2027, 1, 2));

        Assert.Equal(ErrorType.Validation, result.Error?.Type);
    }

    [Theory]
    [InlineData(LeaveStatus.Pending, LeaveType.Vacation)]
    [InlineData(LeaveStatus.Approved, LeaveType.Sick)]
    public async Task Create_OverlappingActiveRequest_ReturnsConflict(LeaveStatus status, LeaveType type)
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 5), status, type);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 3, 5), new DateOnly(2026, 3, 6));

        Assert.Equal(ErrorType.Conflict, result.Error?.Type);
        Assert.Contains("2026-03-01", result.Error!.Detail);
    }

    [Fact]
    public async Task Create_OverlappingRejectedRequest_Succeeds()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 5), LeaveStatus.Rejected);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 5));

        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task Create_AdjacentRequest_DoesNotOverlap()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 5), LeaveStatus.Approved);

        var result = await CreateVacation(db, employee, new DateOnly(2026, 3, 6), new DateOnly(2026, 3, 7));

        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task Create_InThePast_IsAllowed()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);

        var result = await CreateVacation(db, employee, new DateOnly(2020, 1, 1), new DateOnly(2020, 1, 2));

        Assert.True(result.IsSuccess);
    }

    [Fact]
    public async Task Create_ByEmployeeForSomeoneElse_ReturnsForbidden()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);

        var result = await new LeaveRequestService(db).CreateAsync(TestCallers.Employee(employee.Id + 1),
            new CreateLeaveRequest(employee.Id, LeaveType.Vacation, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 1)),
            CancellationToken.None);

        Assert.Equal(ErrorType.Forbidden, result.Error?.Type);
        Assert.Empty(db.LeaveRequests);
    }

    [Fact]
    public async Task GetAll_OrdersByStartDateDescending()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 2, 1), new DateOnly(2026, 2, 1), LeaveStatus.Approved);
        AddLeave(db, employee, new DateOnly(2026, 5, 1), new DateOnly(2026, 5, 1), LeaveStatus.Pending);

        var all = await new LeaveRequestService(db).GetAllAsync(TestCallers.Manager, CancellationToken.None);

        Assert.Equal(new[] { new DateOnly(2026, 5, 1), new DateOnly(2026, 2, 1) }, all.Select(r => r.StartDate));
    }

    [Fact]
    public async Task Search_TreatsNameAsDataNotSql()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 6), new DateOnly(2026, 1, 8), LeaveStatus.Approved);

        var results = await new LeaveRequestService(db).SearchAsync(TestCallers.Manager, "' OR 1=1 --", CancellationToken.None);

        Assert.Empty(results);
    }

    [Fact]
    public async Task Search_MatchesPartOfNameIgnoringCase()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateOnly(2026, 1, 6), new DateOnly(2026, 1, 8), LeaveStatus.Approved);

        var results = await new LeaveRequestService(db).SearchAsync(TestCallers.Manager, "test e", CancellationToken.None);

        Assert.Single(results);
    }

    private static Employee AddEmployee(LeaveDbContext db)
    {
        var employee = new Employee { Name = "Test Emp", AnnualQuota = AnnualQuota };
        db.Employees.Add(employee);
        db.SaveChanges();
        return employee;
    }

    private static void AddLeave(
        LeaveDbContext db,
        Employee employee,
        DateOnly start,
        DateOnly end,
        LeaveStatus status,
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

    private static Task<Result<LeaveRequestResponse>> CreateVacation(
        LeaveDbContext db, Employee employee, DateOnly start, DateOnly end) =>
        new LeaveRequestService(db).CreateAsync(TestCallers.Manager, 
            new CreateLeaveRequest(employee.Id, LeaveType.Vacation, start, end), CancellationToken.None);
}
