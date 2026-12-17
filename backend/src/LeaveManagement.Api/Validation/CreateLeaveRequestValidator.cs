using FluentValidation;
using LeaveManagement.Api.Contracts;

namespace LeaveManagement.Api.Validation;

public sealed class CreateLeaveRequestValidator : AbstractValidator<CreateLeaveRequest>
{
    public CreateLeaveRequestValidator()
    {
        RuleFor(r => r.EmployeeId).GreaterThan(0);
        RuleFor(r => r.Type).IsInEnum();
        RuleFor(r => r.StartDate).NotEmpty();
        RuleFor(r => r.EndDate).NotEmpty()
            .GreaterThanOrEqualTo(r => r.StartDate)
            .WithMessage("End date must be on or after the start date.");
    }
}
