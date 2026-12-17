using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace LeaveManagement.Api.Auth;

public sealed class JwtSettings
{
    public const string Issuer = "leave-management";
    public const string Audience = "leave-management";
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(8);

    private JwtSettings(SymmetricSecurityKey signingKey)
    {
        SigningKey = signingKey;
    }

    public SymmetricSecurityKey SigningKey { get; }

    // Development falls back to a random key per run; elsewhere a missing key is a startup error.
    public static JwtSettings From(IConfiguration configuration, IHostEnvironment environment)
    {
        var key = configuration["Jwt:Key"];
        if (string.IsNullOrWhiteSpace(key))
        {
            if (!environment.IsDevelopment())
                throw new InvalidOperationException(
                    "Jwt:Key is not set. Use dotnet user-secrets or the Jwt__Key environment variable (at least 32 characters).");
            return new JwtSettings(new SymmetricSecurityKey(RandomNumberGenerator.GetBytes(64)));
        }

        var bytes = Encoding.UTF8.GetBytes(key);
        if (bytes.Length < 32)
            throw new InvalidOperationException("Jwt:Key must be at least 32 bytes long.");
        return new JwtSettings(new SymmetricSecurityKey(bytes));
    }
}
