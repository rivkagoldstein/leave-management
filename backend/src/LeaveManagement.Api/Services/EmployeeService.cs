using LeaveManagement.Api.Common;
using LeaveManagement.Api.Contracts;
using LeaveManagement.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace LeaveManagement.Api.Services;

public sealed class EmployeeService
{
    private readonly LeaveDbContext _db;
    private readonly TimeProvider _time;

    public EmployeeService(LeaveDbContext db, TimeProvider time)
    {
        _db = db;
        _time = time;
    }

    public async Task<IReadOnlyList<EmployeeResponse>> GetAllAsync(Caller caller, CancellationToken ct) =>
        await _db.Employees
            .AsNoTracking()
            .Where(e => caller.IsManager || e.Id == caller.EmployeeId)
            .OrderBy(e => e.Name)
            .Select(e => new EmployeeResponse(e.Id, e.Name, e.AnnualQuota))
            .ToListAsync(ct);

    public async Task<Result<EmployeeBalanceResponse>> GetBalanceAsync(
        Caller caller, int employeeId, int? year, CancellationToken ct)
    {
        if (!caller.CanAccess(employeeId))
            return Error.Forbidden("You can only see your own balance.");

        var employee = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == employeeId, ct);
        if (employee is null)
            return Error.NotFound($"Employee {employeeId} was not found.");

        var targetYear = year ?? _time.GetLocalNow().Year;
        if (targetYear is < 1 or > 9999)
            return Error.Validation("Year must be between 1 and 9999.");

        var reserved = await _db.LeaveRequests.ReservedVacationAsync(employeeId, targetYear, targetYear, ct);
        var reservedDays = LeaveBalance.ReservedDays(reserved, targetYear);

        return new EmployeeBalanceResponse(
            employeeId, targetYear, employee.AnnualQuota, reservedDays, employee.AnnualQuota - reservedDays);
    }
}
