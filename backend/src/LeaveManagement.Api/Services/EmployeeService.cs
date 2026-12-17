using LeaveManagement.Api.Contracts;
using LeaveManagement.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace LeaveManagement.Api.Services;

public sealed class EmployeeService
{
    private readonly LeaveDbContext _db;

    public EmployeeService(LeaveDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<EmployeeResponse>> GetAllAsync(CancellationToken ct) =>
        await _db.Employees
            .AsNoTracking()
            .OrderBy(e => e.Name)
            .Select(e => new EmployeeResponse(e.Id, e.Name, e.AnnualQuota))
            .ToListAsync(ct);
}
