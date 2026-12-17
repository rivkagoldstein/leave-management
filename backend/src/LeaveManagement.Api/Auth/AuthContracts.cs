using LeaveManagement.Api.Models;

namespace LeaveManagement.Api.Auth;

public sealed record LoginRequest(string Username, string Password);

public sealed record AuthUser(int EmployeeId, string Name, EmployeeRole Role);

public sealed record LoginResponse(string AccessToken, DateTimeOffset ExpiresAt, AuthUser User);
