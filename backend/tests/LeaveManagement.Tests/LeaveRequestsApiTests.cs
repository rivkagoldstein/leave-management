using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace LeaveManagement.Tests;

public class LeaveRequestsApiTests : IClassFixture<ApiFactory>, IAsyncLifetime
{
    private readonly ApiFactory _factory;
    private HttpClient _client = null!;

    public LeaveRequestsApiTests(ApiFactory factory)
    {
        _factory = factory;
    }

    public async Task InitializeAsync() => _client = await _factory.CreateClientAsAsync("noa", "Noa123!");

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task GetAll_ReturnsFlatContractWithNumericEnumsAndPlainDates()
    {
        var json = await _client.GetFromJsonAsync<JsonElement>("/api/leave-requests");

        var seeded = json.EnumerateArray().Single(r => r.GetProperty("employeeId").GetInt32() == 1);
        Assert.Equal("Dana Levi", seeded.GetProperty("employeeName").GetString());
        Assert.Equal("2026-01-06", seeded.GetProperty("startDate").GetString());
        Assert.Equal(JsonValueKind.Number, seeded.GetProperty("type").ValueKind);
        Assert.Equal(JsonValueKind.Number, seeded.GetProperty("status").ValueKind);
        Assert.False(seeded.TryGetProperty("employee", out _));
    }

    [Fact]
    public async Task Create_Valid_Returns201WithLocation()
    {
        var response = await _client.PostAsJsonAsync("/api/leave-requests",
            new { employeeId = 2, type = 1, startDate = "2026-04-01", endDate = "2026-04-02" });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(2, body.GetProperty("days").GetInt32());

        var fetched = await _client.GetAsync(response.Headers.Location);
        Assert.Equal(HttpStatusCode.OK, fetched.StatusCode);
    }

    [Fact]
    public async Task Create_EndBeforeStart_Returns400ValidationProblem()
    {
        var response = await _client.PostAsJsonAsync("/api/leave-requests",
            new { employeeId = 1, type = 0, startDate = "2026-04-02", endDate = "2026-04-01" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(problem.GetProperty("errors").TryGetProperty("EndDate", out _));
    }

    [Fact]
    public async Task Create_EndFarInTheFuture_Returns400ValidationProblem()
    {
        var response = await _client.PostAsJsonAsync("/api/leave-requests",
            new { employeeId = 2, type = 1, startDate = "2026-11-01", endDate = "9999-12-31" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(problem.GetProperty("errors").TryGetProperty("EndDate", out _));
    }

    [Fact]
    public async Task Create_UnknownEmployee_Returns404Problem()
    {
        var response = await _client.PostAsJsonAsync("/api/leave-requests",
            new { employeeId = 999, type = 0, startDate = "2026-04-01", endDate = "2026-04-01" });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Create_OverBalance_Returns400Problem()
    {
        var response = await _client.PostAsJsonAsync("/api/leave-requests",
            new { employeeId = 1, type = 0, startDate = "2026-06-01", endDate = "2026-06-05" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Not enough vacation balance.", problem.GetProperty("detail").GetString());
    }

    [Fact]
    public async Task Approve_Pending_Returns200ThenSecondApprove409()
    {
        var created = await _client.PostAsJsonAsync("/api/leave-requests",
            new { employeeId = 2, type = 2, startDate = "2026-08-01", endDate = "2026-08-01" });
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();

        var approved = await _client.PostAsync($"/api/leave-requests/{id}/approve", null);
        var again = await _client.PostAsync($"/api/leave-requests/{id}/approve", null);

        Assert.Equal(HttpStatusCode.OK, approved.StatusCode);
        Assert.Equal(1, (await approved.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("status").GetInt32());
        Assert.Equal(HttpStatusCode.Conflict, again.StatusCode);
    }

    [Fact]
    public async Task Approve_Unknown_Returns404()
    {
        var response = await _client.PostAsync("/api/leave-requests/12345/approve", null);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetById_Unknown_Returns404()
    {
        var response = await _client.GetAsync("/api/leave-requests/12345");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
