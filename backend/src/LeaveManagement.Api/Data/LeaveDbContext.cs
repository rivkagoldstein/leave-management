using LeaveManagement.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LeaveManagement.Api.Data;

public class LeaveDbContext : DbContext
{
    public LeaveDbContext(DbContextOptions<LeaveDbContext> options) : base(options) { }

    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<LeaveRequest> LeaveRequests => Set<LeaveRequest>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<LeaveRequest>()
            .HasIndex(r => new { r.EmployeeId, r.Status, r.StartDate });
    }

    public static void Seed(LeaveDbContext db)
    {
        if (db.Employees.Any()) return;

        var dana = new Employee { Name = "Dana Levi", AnnualQuota = 20 };
        var yossi = new Employee { Name = "Yossi Cohen", AnnualQuota = 14 };
        db.Employees.AddRange(dana, yossi);
        db.SaveChanges();

        db.LeaveRequests.Add(new LeaveRequest
        {
            EmployeeId = dana.Id,
            Type = LeaveType.Vacation,
            StartDate = new DateOnly(2026, 1, 6),
            EndDate = new DateOnly(2026, 1, 23),
            Days = 18,
            Status = LeaveStatus.Approved
        });
        db.SaveChanges();
    }
}
