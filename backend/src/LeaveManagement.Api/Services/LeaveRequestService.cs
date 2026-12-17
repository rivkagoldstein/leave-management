using LeaveManagement.Api.Common;
using LeaveManagement.Api.Contracts;
using LeaveManagement.Api.Data;
using LeaveManagement.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LeaveManagement.Api.Services;

public sealed class LeaveRequestService
{
    private readonly LeaveDbContext _db;

    public LeaveRequestService(LeaveDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<LeaveRequestResponse>> GetAllAsync(CancellationToken ct) =>
        await ProjectToResponse(_db.LeaveRequests.OrderByDescending(r => r.StartDate)).ToListAsync(ct);

    public async Task<Result<LeaveRequestResponse>> GetByIdAsync(int id, CancellationToken ct)
    {
        var request = await ProjectToResponse(_db.LeaveRequests.Where(r => r.Id == id)).FirstOrDefaultAsync(ct);
        return request is null ? Error.NotFound($"Leave request {id} was not found.") : request;
    }

    public async Task<IReadOnlyList<LeaveRequestResponse>> SearchAsync(string name, CancellationToken ct)
    {
        var term = name.ToLower();
        var query = _db.LeaveRequests
            .Where(r => r.Employee!.Name.ToLower().Contains(term))
            .OrderByDescending(r => r.StartDate);
        return await ProjectToResponse(query).ToListAsync(ct);
    }

    public async Task<Result<LeaveRequestResponse>> CreateAsync(CreateLeaveRequest command, CancellationToken ct)
    {
        var employee = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == command.EmployeeId, ct);
        if (employee is null)
            return Error.NotFound($"Employee {command.EmployeeId} was not found.");

        var requested = new DateRange(command.StartDate, command.EndDate);

        var overlapping = await FindOverlapAsync(employee.Id, requested, ct);
        if (overlapping is not null)
            return Error.Conflict(
                $"The employee already has a pending or approved request from {overlapping.Value.Start:yyyy-MM-dd} to {overlapping.Value.End:yyyy-MM-dd}.");

        if (command.Type == LeaveType.Vacation && await ExceedsBalanceAsync(employee, requested, ct))
            return Error.Validation("Not enough vacation balance.");

        var request = new LeaveRequest
        {
            EmployeeId = employee.Id,
            Type = command.Type,
            StartDate = command.StartDate,
            EndDate = command.EndDate,
            Days = requested.Days,
            Status = LeaveStatus.Pending
        };

        _db.LeaveRequests.Add(request);
        await _db.SaveChangesAsync(ct);

        return request.ToResponse(employee.Name);
    }

    private Task<DateRange?> FindOverlapAsync(int employeeId, DateRange requested, CancellationToken ct) =>
        _db.LeaveRequests
            .AsNoTracking()
            .Active(employeeId)
            .Where(r => r.StartDate <= requested.End && r.EndDate >= requested.Start)
            .OrderBy(r => r.StartDate)
            .Select(r => (DateRange?)new DateRange(r.StartDate, r.EndDate))
            .FirstOrDefaultAsync(ct);

    private async Task<bool> ExceedsBalanceAsync(Employee employee, DateRange requested, CancellationToken ct)
    {
        var reserved = await _db.LeaveRequests.ReservedVacationAsync(
            employee.Id, requested.Start.Year, requested.End.Year, ct);
        return LeaveBalance.Exceeds(employee.AnnualQuota, reserved, requested);
    }

    private static IQueryable<LeaveRequestResponse> ProjectToResponse(IQueryable<LeaveRequest> query) =>
        query.AsNoTracking().Select(r => new LeaveRequestResponse(
            r.Id, r.EmployeeId, r.Employee!.Name, r.Type, r.StartDate, r.EndDate, r.Days, r.Status));
}
