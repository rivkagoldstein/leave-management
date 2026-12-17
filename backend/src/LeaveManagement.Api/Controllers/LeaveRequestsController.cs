using FluentValidation;
using LeaveManagement.Api.Auth;
using LeaveManagement.Api.Common;
using LeaveManagement.Api.Contracts;
using LeaveManagement.Api.Services;
using Microsoft.AspNetCore.Authorization;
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

    private Caller Caller => Caller.From(User);

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) =>
        Ok(await _leaveRequests.GetAllAsync(Caller, ct));

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct) =>
        this.ToActionResult(await _leaveRequests.GetByIdAsync(Caller, id, ct), Ok);

    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] string name, CancellationToken ct) =>
        Ok(await _leaveRequests.SearchAsync(Caller, name, ct));

    [Authorize(Policy = AuthClaims.ManagerPolicy)]
    [HttpPost("{id:int}/approve")]
    public async Task<IActionResult> Approve(int id, CancellationToken ct) =>
        this.ToActionResult(await _leaveRequests.ApproveAsync(Caller, id, ct), Ok);

    [Authorize(Policy = AuthClaims.ManagerPolicy)]
    [HttpPost("{id:int}/reject")]
    public async Task<IActionResult> Reject(int id, CancellationToken ct) =>
        this.ToActionResult(await _leaveRequests.RejectAsync(Caller, id, ct), Ok);

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateLeaveRequest request, CancellationToken ct)
    {
        var validation = await _createValidator.ValidateAsync(request, ct);
        if (!validation.IsValid)
            return this.ValidationProblem(validation);

        var result = await _leaveRequests.CreateAsync(Caller, request, ct);
        return this.ToActionResult(result, created => CreatedAtAction(nameof(GetById), new { id = created.Id }, created));
    }
}
