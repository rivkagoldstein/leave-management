using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using LeaveManagement.Api.Common;
using LeaveManagement.Api.Data;
using LeaveManagement.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace LeaveManagement.Api.Auth;

public sealed class AuthService
{
    private const string InvalidCredentials = "Invalid username or password.";

    private static readonly PasswordHasher<Employee> Hasher = new();
    private static readonly string DummyHash = Hasher.HashPassword(new Employee(), Guid.NewGuid().ToString());

    private readonly LeaveDbContext _db;
    private readonly JwtSettings _jwt;
    private readonly TimeProvider _time;

    public AuthService(LeaveDbContext db, JwtSettings jwt, TimeProvider time)
    {
        _db = db;
        _jwt = jwt;
        _time = time;
    }

    public async Task<Result<LoginResponse>> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var username = request.Username?.Trim() ?? string.Empty;
        var employee = await _db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Username == username, ct);

        // Hash even for unknown users so both failures take about the same time.
        var hash = employee?.PasswordHash ?? DummyHash;
        var verified = Hasher.VerifyHashedPassword(employee ?? new Employee(), hash, request.Password ?? string.Empty);
        if (employee is null || verified == PasswordVerificationResult.Failed)
            return Error.Unauthorized(InvalidCredentials);

        var expiresAt = _time.GetUtcNow().Add(JwtSettings.Lifetime);
        return new LoginResponse(CreateToken(employee, expiresAt), expiresAt,
            new AuthUser(employee.Id, employee.Name, employee.Role));
    }

    private string CreateToken(Employee employee, DateTimeOffset expiresAt)
    {
        var token = new JwtSecurityToken(
            issuer: JwtSettings.Issuer,
            audience: JwtSettings.Audience,
            claims: new[]
            {
                new Claim(AuthClaims.Subject, employee.Id.ToString()),
                new Claim(AuthClaims.Name, employee.Name),
                new Claim(AuthClaims.Role, employee.Role.ToString())
            },
            notBefore: _time.GetUtcNow().UtcDateTime,
            expires: expiresAt.UtcDateTime,
            signingCredentials: new SigningCredentials(_jwt.SigningKey, SecurityAlgorithms.HmacSha256));

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
