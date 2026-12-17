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

    public async Task<IReadOnlyList<LeaveRequestResponse>> GetAllAsync(Caller caller, CancellationToken ct) =>
        await ProjectToResponse(VisibleTo(caller).OrderByDescending(r => r.StartDate)).ToListAsync(ct);

    public async Task<Result<LeaveRequestResponse>> GetByIdAsync(Caller caller, int id, CancellationToken ct)
    {
        var request = await ProjectToResponse(VisibleTo(caller).Where(r => r.Id == id)).FirstOrDefaultAsync(ct);
        return request is null ? RequestNotFound(id) : request;
    }

    public async Task<IReadOnlyList<LeaveRequestResponse>> SearchAsync(Caller caller, string name, CancellationToken ct)
    {
        var term = name.ToLower();
        var query = VisibleTo(caller)
            .Where(r => r.Employee!.Name.ToLower().Contains(term))
            .OrderByDescending(r => r.StartDate);
        return await ProjectToResponse(query).ToListAsync(ct);
    }

    public async Task<Result<LeaveRequestResponse>> CreateAsync(Caller caller, CreateLeaveRequest command, CancellationToken ct)
    {
        if (!caller.CanAccess(command.EmployeeId))
            return Error.Forbidden("You can only create leave requests for yourself.");

        var employee = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == command.EmployeeId, ct);
        if (employee is null)
            return Error.NotFound($"Employee {command.EmployeeId} was not found.");

        await using var transaction = await _db.Database.BeginTransactionAsync(ct);
        await _db.LockEmployeeAsync(employee.Id, ct);

        var requested = new DateRange(command.StartDate, command.EndDate);

        var overlapping = await FindOverlapAsync(employee.Id, requested, ct);
        if (overlapping is not null)
            return Error.Conflict(
                $"The employee already has a pending or approved request from {overlapping.Value.Start:yyyy-MM-dd} to {overlapping.Value.End:yyyy-MM-dd}.");

        if (command.Type == LeaveType.Vacation && await ExceedsBalanceAsync(employee, requested, ct))
            return NotEnoughBalance();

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
        await transaction.CommitAsync(ct);

        return request.ToResponse(employee.Name);
    }

    public Task<Result<LeaveRequestResponse>> ApproveAsync(Caller caller, int id, CancellationToken ct) =>
        DecideAsync(caller, id, LeaveStatus.Approved, ct);

    public Task<Result<LeaveRequestResponse>> RejectAsync(Caller caller, int id, CancellationToken ct) =>
        DecideAsync(caller, id, LeaveStatus.Rejected, ct);

    private async Task<Result<LeaveRequestResponse>> DecideAsync(
        Caller caller, int id, LeaveStatus decision, CancellationToken ct)
    {
        if (!caller.IsManager)
            return Error.Forbidden("Only managers can approve or reject leave requests.");

        var employeeId = await _db.LeaveRequests
            .Where(r => r.Id == id)
            .Select(r => (int?)r.EmployeeId)
            .FirstOrDefaultAsync(ct);
        if (employeeId is null)
            return RequestNotFound(id);

        await using var transaction = await _db.Database.BeginTransactionAsync(ct);
        await _db.LockEmployeeAsync(employeeId.Value, ct);

        var request = await _db.LeaveRequests.Include(r => r.Employee).FirstAsync(r => r.Id == id, ct);
        if (request.EmployeeId == caller.EmployeeId)
            return Error.Forbidden("You can't decide on your own leave request.");

        if (request.Status != LeaveStatus.Pending)
            return Error.Conflict($"Leave request {id} was already {request.Status.ToString().ToLower()}.");

        if (decision == LeaveStatus.Approved
            && request.Type == LeaveType.Vacation
            && await ExceedsBalanceAsync(request.Employee!, new DateRange(request.StartDate, request.EndDate), ct, request.Id))
            return NotEnoughBalance();

        request.Status = decision;
        await _db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);

        return request.ToResponse(request.Employee!.Name);
    }

    private Task<DateRange?> FindOverlapAsync(int employeeId, DateRange requested, CancellationToken ct) =>
        _db.LeaveRequests
            .AsNoTracking()
            .Active(employeeId)
            .Where(r => r.StartDate <= requested.End && r.EndDate >= requested.Start)
            .OrderBy(r => r.StartDate)
            .Select(r => (DateRange?)new DateRange(r.StartDate, r.EndDate))
            .FirstOrDefaultAsync(ct);

    private async Task<bool> ExceedsBalanceAsync(
        Employee employee, DateRange requested, CancellationToken ct, int? excludeRequestId = null)
    {
        var reserved = await _db.LeaveRequests.ReservedVacationAsync(
            employee.Id, requested.Start.Year, requested.End.Year, ct, excludeRequestId);
        return LeaveBalance.Exceeds(employee.AnnualQuota, reserved, requested);
    }

    private IQueryable<LeaveRequest> VisibleTo(Caller caller) =>
        _db.LeaveRequests.Where(r => caller.IsManager || r.EmployeeId == caller.EmployeeId);

    private static Error RequestNotFound(int id) => Error.NotFound($"Leave request {id} was not found.");

    private static Error NotEnoughBalance() => Error.Validation("Not enough vacation balance.");

    private static IQueryable<LeaveRequestResponse> ProjectToResponse(IQueryable<LeaveRequest> query) =>
        query.AsNoTracking().Select(r => new LeaveRequestResponse(
            r.Id, r.EmployeeId, r.Employee!.Name, r.Type, r.StartDate, r.EndDate, r.Days, r.Status));
}
