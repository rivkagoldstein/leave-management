using LeaveManagement.Api.Common;
using LeaveManagement.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace LeaveManagement.Api.Controllers;

[ApiController]
[Route("api/employees")]
public class EmployeesController : ControllerBase
{
    private readonly EmployeeService _employees;

    public EmployeesController(EmployeeService employees)
    {
        _employees = employees;
    }

    private Caller Caller => Caller.From(User);

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) =>
        Ok(await _employees.GetAllAsync(Caller, ct));

    [HttpGet("{id:int}/balance")]
    public async Task<IActionResult> GetBalance(int id, [FromQuery] int? year, CancellationToken ct) =>
        this.ToActionResult(await _employees.GetBalanceAsync(Caller, id, year, ct), Ok);
}
