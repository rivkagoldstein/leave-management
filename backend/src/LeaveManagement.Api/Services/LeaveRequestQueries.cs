using LeaveManagement.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LeaveManagement.Api.Services;

public static class LeaveRequestQueries
{
    public static IQueryable<LeaveRequest> Active(this IQueryable<LeaveRequest> requests, int employeeId) =>
        requests.Where(r => r.EmployeeId == employeeId && r.Status != LeaveStatus.Rejected);

    public static Task<List<DateRange>> ReservedVacationAsync(
        this IQueryable<LeaveRequest> requests, int employeeId, int fromYear, int toYear, CancellationToken ct,
        int? excludeRequestId = null)
    {
        var firstDay = new DateOnly(fromYear, 1, 1);
        var lastDay = new DateOnly(toYear, 12, 31);

        return requests
            .AsNoTracking()
            .Active(employeeId)
            .Where(r => r.Type == LeaveType.Vacation && r.StartDate <= lastDay && r.EndDate >= firstDay)
            .Where(r => excludeRequestId == null || r.Id != excludeRequestId)
            .Select(r => new DateRange(r.StartDate, r.EndDate))
            .ToListAsync(ct);
    }
}
