using System.Security.Claims;
using LeaveManagement.Api.Auth;

namespace LeaveManagement.Api.Common;

public sealed record Caller(int EmployeeId, bool IsManager)
{
    public bool CanAccess(int employeeId) => IsManager || employeeId == EmployeeId;

    public static Caller From(ClaimsPrincipal user) =>
        new(int.Parse(user.FindFirstValue(AuthClaims.Subject)!), user.IsInRole(nameof(Models.EmployeeRole.Manager)));
}
