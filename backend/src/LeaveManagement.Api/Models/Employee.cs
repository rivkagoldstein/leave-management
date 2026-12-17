namespace LeaveManagement.Api.Models;

public enum EmployeeRole
{
    Employee = 0,
    Manager = 1
}

public class Employee
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int AnnualQuota { get; set; }

    public string Username { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public EmployeeRole Role { get; set; } = EmployeeRole.Employee;

    public List<LeaveRequest> LeaveRequests { get; set; } = new();
}
