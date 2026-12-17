using LeaveManagement.Api.Controllers;
using LeaveManagement.Api.Data;
using LeaveManagement.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Xunit;

namespace LeaveManagement.Tests;

public class LeaveRequestsTests : IClassFixture<TestDatabase>
{
    private const int AnnualQuota = 20;

    private readonly TestDatabase _database;

    public LeaveRequestsTests(TestDatabase database)
    {
        _database = database;
    }

    [Fact]
    public void Create_WithinQuota_Succeeds()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);

        var result = CreateVacation(db, employee, new DateTime(2026, 3, 1), new DateTime(2026, 3, 3));

        Assert.IsType<OkObjectResult>(result);
        Assert.Single(db.LeaveRequests);
    }

    [Fact]
    public void Create_WhenRequestExceedsRemainingBalance_ReturnsBadRequest()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateTime(2026, 1, 6), new DateTime(2026, 1, 23), LeaveStatus.Approved);

        var result = CreateVacation(db, employee, new DateTime(2026, 3, 1), new DateTime(2026, 3, 5));

        Assert.IsType<BadRequestObjectResult>(result);
        Assert.Single(db.LeaveRequests);
    }

    [Fact]
    public void Create_WhenRequestUsesExactlyRemainingBalance_Succeeds()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateTime(2026, 1, 6), new DateTime(2026, 1, 23), LeaveStatus.Approved);

        var result = CreateVacation(db, employee, new DateTime(2026, 3, 1), new DateTime(2026, 3, 2));

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public void Create_CountsPendingRequestsAgainstBalance()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateTime(2026, 1, 6), new DateTime(2026, 1, 23), LeaveStatus.Pending);

        var result = CreateVacation(db, employee, new DateTime(2026, 3, 1), new DateTime(2026, 3, 5));

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public void Create_IgnoresRejectedRequests()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateTime(2026, 1, 6), new DateTime(2026, 1, 23), LeaveStatus.Rejected);

        var result = CreateVacation(db, employee, new DateTime(2026, 3, 1), new DateTime(2026, 3, 5));

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public void Create_IgnoresVacationFromPreviousYear()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateTime(2025, 6, 1), new DateTime(2025, 6, 18), LeaveStatus.Approved);

        var result = CreateVacation(db, employee, new DateTime(2026, 3, 1), new DateTime(2026, 3, 5));

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public void Create_IgnoresNonVacationLeave()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateTime(2026, 1, 6), new DateTime(2026, 1, 23), LeaveStatus.Approved, LeaveType.Sick);

        var result = CreateVacation(db, employee, new DateTime(2026, 3, 1), new DateTime(2026, 3, 5));

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public void Create_CrossYearRequest_CountsOnlyDaysWithinEachYear()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateTime(2026, 1, 6), new DateTime(2026, 1, 23), LeaveStatus.Approved);

        var result = CreateVacation(db, employee, new DateTime(2026, 12, 30), new DateTime(2027, 1, 10));

        Assert.IsType<OkObjectResult>(result);
    }

    [Fact]
    public void Create_CrossYearRequest_WhenFirstYearPortionExceedsBalance_ReturnsBadRequest()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateTime(2026, 1, 6), new DateTime(2026, 1, 23), LeaveStatus.Approved);

        var result = CreateVacation(db, employee, new DateTime(2026, 12, 29), new DateTime(2027, 1, 2));

        Assert.IsType<BadRequestObjectResult>(result);
    }

    [Fact]
    public void Search_TreatsNameAsDataNotSql()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateTime(2026, 1, 6), new DateTime(2026, 1, 8), LeaveStatus.Approved);

        var result = new LeaveRequestsController(db).Search("' OR 1=1 --");

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Empty(Assert.IsAssignableFrom<IEnumerable<LeaveRequest>>(ok.Value));
    }

    [Fact]
    public void Search_MatchesPartOfNameIgnoringCase()
    {
        using var db = _database.NewDb();
        var employee = AddEmployee(db);
        AddLeave(db, employee, new DateTime(2026, 1, 6), new DateTime(2026, 1, 8), LeaveStatus.Approved);

        var result = new LeaveRequestsController(db).Search("test e");

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Single(Assert.IsAssignableFrom<IEnumerable<LeaveRequest>>(ok.Value));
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
        DateTime start,
        DateTime end,
        LeaveStatus status,
        LeaveType type = LeaveType.Vacation)
    {
        db.LeaveRequests.Add(new LeaveRequest
        {
            EmployeeId = employee.Id,
            Type = type,
            StartDate = start,
            EndDate = end,
            Days = (end - start).Days + 1,
            Status = status
        });
        db.SaveChanges();
    }

    private static IActionResult CreateVacation(LeaveDbContext db, Employee employee, DateTime start, DateTime end) =>
        new LeaveRequestsController(db).Create(new CreateLeaveRequestDto
        {
            EmployeeId = employee.Id,
            Type = LeaveType.Vacation,
            StartDate = start,
            EndDate = end
        });
}
