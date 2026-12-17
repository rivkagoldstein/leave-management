namespace LeaveManagement.Api.Common;

public enum ErrorType
{
    NotFound,
    Validation,
    Conflict
}

public sealed record Error(ErrorType Type, string Detail)
{
    public static Error NotFound(string detail) => new(ErrorType.NotFound, detail);
    public static Error Validation(string detail) => new(ErrorType.Validation, detail);
    public static Error Conflict(string detail) => new(ErrorType.Conflict, detail);
}

public sealed class Result<T>
{
    private Result(T? value, Error? error)
    {
        Value = value;
        Error = error;
    }

    public T? Value { get; }
    public Error? Error { get; }
    public bool IsSuccess => Error is null;

    public static implicit operator Result<T>(T value) => new(value, null);
    public static implicit operator Result<T>(Error error) => new(default, error);
}
