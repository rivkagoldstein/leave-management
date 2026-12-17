using Microsoft.EntityFrameworkCore;

namespace LeaveManagement.Api.Data;

public static class EmployeeLock
{
    // Serializes balance-changing work per employee. PostgreSQL locks the employee row;
    // SQLite already takes a database-wide write lock when the transaction begins.
    public static async Task<bool> LockEmployeeAsync(this LeaveDbContext db, int employeeId, CancellationToken ct)
    {
        var query = db.Database.IsNpgsql()
            ? db.Database.SqlQuery<int>($"SELECT \"Id\" AS \"Value\" FROM \"Employees\" WHERE \"Id\" = {employeeId} FOR UPDATE")
            : db.Database.SqlQuery<int>($"SELECT \"Id\" AS \"Value\" FROM \"Employees\" WHERE \"Id\" = {employeeId}");

        return (await query.ToListAsync(ct)).Count > 0;
    }
}
