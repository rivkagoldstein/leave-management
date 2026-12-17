using LeaveManagement.Api.Models;

namespace LeaveManagement.Api.Contracts;

public sealed record CreateLeaveRequest(int EmployeeId, LeaveType Type, DateOnly StartDate, DateOnly EndDate);

public sealed record LeaveRequestResponse(
    int Id,
    int EmployeeId,
    string EmployeeName,
    LeaveType Type,
    DateOnly StartDate,
    DateOnly EndDate,
    int Days,
    LeaveStatus Status);

public sealed record EmployeeResponse(int Id, string Name, int AnnualQuota);

public sealed record EmployeeBalanceResponse(int EmployeeId, int Year, int AnnualQuota, int ReservedDays, int RemainingDays);

public static class ContractMapping
{
    public static LeaveRequestResponse ToResponse(this LeaveRequest request, string employeeName) =>
        new(request.Id, request.EmployeeId, employeeName, request.Type,
            request.StartDate, request.EndDate, request.Days, request.Status);

    public static EmployeeResponse ToResponse(this Employee employee) =>
        new(employee.Id, employee.Name, employee.AnnualQuota);
}
