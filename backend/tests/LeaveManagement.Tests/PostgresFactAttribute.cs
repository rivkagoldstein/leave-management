using Xunit;

namespace LeaveManagement.Tests;

// Concurrency tests need real parallel connections, so they run on PostgreSQL only.
public sealed class PostgresFactAttribute : FactAttribute
{
    public PostgresFactAttribute()
    {
        if (TestDatabase.UseSqlite)
            Skip = "Needs PostgreSQL (Docker).";
    }
}
