using FluentValidation;
using LeaveManagement.Api.Common;
using LeaveManagement.Api.Contracts;
using LeaveManagement.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace LeaveManagement.Api.Controllers;

[ApiController]
[Route("api/leave-requests")]
public class LeaveRequestsController : ControllerBase
{
    private readonly LeaveRequestService _leaveRequests;
    private readonly IValidator<CreateLeaveRequest> _createValidator;

    public LeaveRequestsController(LeaveRequestService leaveRequests, IValidator<CreateLeaveRequest> createValidator)
    {
        _leaveRequests = leaveRequests;
        _createValidator = createValidator;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) =>
        Ok(await _leaveRequests.GetAllAsync(ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct) =>
        this.ToActionResult(await _leaveRequests.GetByIdAsync(id, ct), Ok);

    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] string name, CancellationToken ct) =>
        Ok(await _leaveRequests.SearchAsync(name, ct));

    [HttpPost("{id:int}/approve")]
    public async Task<IActionResult> Approve(int id, CancellationToken ct) =>
        this.ToActionResult(await _leaveRequests.ApproveAsync(id, ct), Ok);

    [HttpPost("{id:int}/reject")]
    public async Task<IActionResult> Reject(int id, CancellationToken ct) =>
        this.ToActionResult(await _leaveRequests.RejectAsync(id, ct), Ok);

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateLeaveRequest request, CancellationToken ct)
    {
        var validation = await _createValidator.ValidateAsync(request, ct);
        if (!validation.IsValid)
            return this.ValidationProblem(validation);

        var result = await _leaveRequests.CreateAsync(request, ct);
        return this.ToActionResult(result, created => CreatedAtAction(nameof(GetById), new { id = created.Id }, created));
    }
}
