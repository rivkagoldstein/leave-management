using LeaveManagement.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace LeaveManagement.Api.Data;

public class LeaveDbContext : DbContext
{
    public LeaveDbContext(DbContextOptions<LeaveDbContext> options) : base(options) { }

    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<LeaveRequest> LeaveRequests => Set<LeaveRequest>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Employee>().HasIndex(e => e.Username).IsUnique();
    }

    // Demo accounts for the assignment; the passwords are documented in the README.
    public static void Seed(LeaveDbContext db)
    {
        if (db.Employees.Any()) return;

        var hasher = new PasswordHasher<Employee>();
        Employee Create(string name, string username, string password, int quota, EmployeeRole role)
        {
            var employee = new Employee { Name = name, Username = username, AnnualQuota = quota, Role = role };
            employee.PasswordHash = hasher.HashPassword(employee, password);
            return employee;
        }

        var dana = Create("Dana Levi", "dana", "Dana123!", 20, EmployeeRole.Employee);
        db.Employees.Add(dana);
        db.Employees.Add(Create("Yossi Cohen", "yossi", "Yossi123!", 14, EmployeeRole.Employee));
        db.Employees.Add(Create("Noa Bar", "noa", "Noa123!", 20, EmployeeRole.Manager));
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
