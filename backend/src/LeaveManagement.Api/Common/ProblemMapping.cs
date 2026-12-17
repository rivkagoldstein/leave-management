using FluentValidation.Results;
using Microsoft.AspNetCore.Mvc;

namespace LeaveManagement.Api.Common;

public static class ProblemMapping
{
    public static IActionResult ToActionResult<T>(
        this ControllerBase controller, Result<T> result, Func<T, IActionResult> onSuccess) =>
        result.IsSuccess ? onSuccess(result.Value!) : controller.Problem(result.Error!);

    public static IActionResult Problem(this ControllerBase controller, Error error)
    {
        var (status, title) = error.Type switch
        {
            ErrorType.NotFound => (StatusCodes.Status404NotFound, "Not found"),
            ErrorType.Conflict => (StatusCodes.Status409Conflict, "Conflict"),
            ErrorType.Unauthorized => (StatusCodes.Status401Unauthorized, "Unauthorized"),
            ErrorType.Forbidden => (StatusCodes.Status403Forbidden, "Forbidden"),
            _ => (StatusCodes.Status400BadRequest, "Invalid request")
        };
        return controller.Problem(detail: error.Detail, statusCode: status, title: title);
    }

    public static IActionResult ValidationProblem(this ControllerBase controller, ValidationResult validation)
    {
        var errors = validation.Errors
            .GroupBy(e => e.PropertyName)
            .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
        return controller.ValidationProblem(new ValidationProblemDetails(errors));
    }
}
