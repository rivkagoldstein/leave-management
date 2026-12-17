using LeaveManagement.Api.Common;

namespace LeaveManagement.Tests;

public static class TestCallers
{
    public static readonly Caller Manager = new(0, true);

    public static Caller Employee(int id) => new(id, false);
}
