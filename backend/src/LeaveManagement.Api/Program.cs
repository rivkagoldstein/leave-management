using FluentValidation;
using LeaveManagement.Api.Contracts;
using LeaveManagement.Api.Data;
using LeaveManagement.Api.Services;
using LeaveManagement.Api.Validation;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// PostgreSQL by default; Database:Provider=Sqlite runs against a local file (see README).
var useSqlite = string.Equals(
    builder.Configuration["Database:Provider"], "Sqlite", StringComparison.OrdinalIgnoreCase);

var connectionString = builder.Configuration.GetConnectionString(useSqlite ? "LeaveSqlite" : "Leave");
if (string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException(
        "ConnectionStrings:Leave is not set. Use dotnet user-secrets or the ConnectionStrings__Leave environment variable, or set Database__Provider=Sqlite.");

builder.Services.AddDbContext<LeaveDbContext>(options =>
{
    if (useSqlite)
        options.UseSqlite(connectionString);
    else
        options.UseNpgsql(connectionString);
});

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddScoped<LeaveRequestService>();
builder.Services.AddScoped<EmployeeService>();
builder.Services.AddSingleton<IValidator<CreateLeaveRequest>, CreateLeaveRequestValidator>();

builder.Services.AddProblemDetails();
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyHeader()
              .AllowAnyMethod());
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<LeaveDbContext>();
    db.Database.EnsureCreated();
    LeaveDbContext.Seed(db);
}

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseSwagger();
app.UseSwaggerUI();
app.UseCors("AllowAngular");
app.MapControllers();

app.Run();

public partial class Program { }
