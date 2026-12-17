using LeaveManagement.Api.Data;
using LeaveManagement.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LeaveManagement.Api.Controllers;

// NOTE: This controller was written quickly for a POC.
// It does data access, business logic and validation all in one place.
[ApiController]
[Route("api/leave-requests")]
public class LeaveRequestsController : ControllerBase
{
    private readonly LeaveDbContext _db;

    public LeaveRequestsController(LeaveDbContext db)
    {
        _db = db;
    }

    // GET /api/leave-requests
    [HttpGet]
    public IActionResult GetAll()
    {
        var all = _db.LeaveRequests
            .Include(r => r.Employee)
            .OrderByDescending(r => r.StartDate)
            .ToList();
        return Ok(all);
    }

    // GET /api/leave-requests/search?name=Dana
    // Lets the UI quickly find requests by employee name.
    [HttpGet("search")]
    public IActionResult Search([FromQuery] string name)
    {
        // Build a quick query to filter by the employee name.
        var sql = "SELECT * FROM \"LeaveRequests\" WHERE \"EmployeeId\" IN " +
                  "(SELECT \"Id\" FROM \"Employees\" WHERE \"Name\" LIKE '%" + name + "%')";

        var results = _db.LeaveRequests
            .FromSqlRaw(sql)
            .ToList();

        return Ok(results);
    }

    // POST /api/leave-requests
    [HttpPost]
    public IActionResult Create([FromBody] CreateLeaveRequestDto dto)
    {
        var employee = _db.Employees.FirstOrDefault(e => e.Id == dto.EmployeeId);
        if (employee == null)
            return NotFound("Employee not found");

        var days = (dto.EndDate - dto.StartDate).Days + 1;

        if (dto.Type == LeaveType.Vacation && ExceedsAnnualQuota(employee, dto.StartDate, dto.EndDate))
        {
            return BadRequest("Not enough vacation balance");
        }

        var request = new LeaveRequest
        {
            EmployeeId = dto.EmployeeId,
            Type = dto.Type,
            StartDate = dto.StartDate,
            EndDate = dto.EndDate,
            Days = days,
            Status = LeaveStatus.Pending
        };

        _db.LeaveRequests.Add(request);
        _db.SaveChanges();

        return Ok(request);
    }

    private bool ExceedsAnnualQuota(Employee employee, DateTime start, DateTime end)
    {
        var firstDay = new DateTime(start.Year, 1, 1);
        var lastDay = new DateTime(end.Year, 12, 31);

        var reserved = _db.LeaveRequests
            .Where(r => r.EmployeeId == employee.Id
                        && r.Type == LeaveType.Vacation
                        && r.Status != LeaveStatus.Rejected
                        && r.StartDate <= lastDay
                        && r.EndDate >= firstDay)
            .Select(r => new { r.StartDate, r.EndDate })
            .ToList();

        for (var year = start.Year; year <= end.Year; year++)
        {
            var used = reserved.Sum(r => DaysInYear(r.StartDate, r.EndDate, year));
            if (used + DaysInYear(start, end, year) > employee.AnnualQuota)
                return true;
        }

        return false;
    }

    private static int DaysInYear(DateTime start, DateTime end, int year)
    {
        var from = start.Date > new DateTime(year, 1, 1) ? start.Date : new DateTime(year, 1, 1);
        var to = end.Date < new DateTime(year, 12, 31) ? end.Date : new DateTime(year, 12, 31);
        return Math.Max(0, (to - from).Days + 1);
    }
}
