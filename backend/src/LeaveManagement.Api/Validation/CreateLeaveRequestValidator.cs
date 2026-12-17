using FluentValidation;
using LeaveManagement.Api.Contracts;

namespace LeaveManagement.Api.Validation;

public sealed class CreateLeaveRequestValidator : AbstractValidator<CreateLeaveRequest>
{
    public const int MaxDays = 365;

    public CreateLeaveRequestValidator(TimeProvider time)
    {
        RuleFor(r => r.EmployeeId).GreaterThan(0);
        RuleFor(r => r.Type).IsInEnum();

        RuleFor(r => r.StartDate).NotEmpty()
            .Must(start => start >= new DateOnly(CurrentYear(time) - 1, 1, 1))
            .WithMessage(_ => $"Start date can't be before {new DateOnly(CurrentYear(time) - 1, 1, 1):yyyy-MM-dd}.");

        RuleFor(r => r.EndDate).NotEmpty()
            .GreaterThanOrEqualTo(r => r.StartDate)
            .WithMessage("End date must be on or after the start date.")
            .Must(end => end <= new DateOnly(CurrentYear(time) + 1, 12, 31))
            .WithMessage(_ => $"End date can't be after {new DateOnly(CurrentYear(time) + 1, 12, 31):yyyy-MM-dd}.");

        RuleFor(r => r)
            .Must(r => r.EndDate.DayNumber - r.StartDate.DayNumber + 1 <= MaxDays)
            .When(r => r.EndDate >= r.StartDate)
            .OverridePropertyName(nameof(CreateLeaveRequest.EndDate))
            .WithMessage($"A leave request can cover at most {MaxDays} days.");
    }

    private static int CurrentYear(TimeProvider time) => time.GetLocalNow().Year;
}
