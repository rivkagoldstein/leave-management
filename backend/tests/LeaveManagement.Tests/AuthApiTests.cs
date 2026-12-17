using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace LeaveManagement.Tests;

public class AuthApiTests : IClassFixture<ApiFactory>
{
    private const int Dana = 1;
    private const int Yossi = 2;

    private readonly ApiFactory _factory;

    public AuthApiTests(ApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Login_ValidCredentials_ReturnsTokenAndUser()
    {
        var response = await _factory.CreateClient().PostAsJsonAsync("/api/auth/login",
            new { username = "noa", password = "Noa123!" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.False(string.IsNullOrEmpty(body.GetProperty("accessToken").GetString()));
        Assert.True(body.GetProperty("expiresAt").GetDateTimeOffset() > DateTimeOffset.UtcNow.AddHours(7));
        Assert.Equal("Noa Bar", body.GetProperty("user").GetProperty("name").GetString());
        Assert.Equal(1, body.GetProperty("user").GetProperty("role").GetInt32());
    }

    [Theory]
    [InlineData("noa", "wrong")]
    [InlineData("nobody", "Noa123!")]
    public async Task Login_BadCredentials_Returns401WithSameMessage(string username, string password)
    {
        var response = await _factory.CreateClient().PostAsJsonAsync("/api/auth/login", new { username, password });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Invalid username or password.", problem.GetProperty("detail").GetString());
    }

    [Theory]
    [InlineData("/api/leave-requests")]
    [InlineData("/api/employees")]
    [InlineData("/api/employees/1/balance")]
    public async Task ProtectedEndpoint_WithoutToken_Returns401Problem(string url)
    {
        var response = await _factory.CreateClient().GetAsync(url);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Employee_CannotApprove()
    {
        var manager = await _factory.CreateClientAsAsync("noa", "Noa123!");
        var id = await CreateRequest(manager, Yossi, "2026-09-01");
        var dana = await _factory.CreateClientAsAsync("dana", "Dana123!");

        var response = await dana.PostAsync($"/api/leave-requests/{id}/approve", null);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Manager_CannotDecideOwnRequest()
    {
        var noa = await _factory.CreateClientAsAsync("noa", "Noa123!");
        var id = await CreateRequest(noa, 3, "2026-09-10");

        var response = await noa.PostAsync($"/api/leave-requests/{id}/reject", null);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("You can't decide on your own leave request.", problem.GetProperty("detail").GetString());
    }

    [Fact]
    public async Task Employee_SeesOnlyOwnRequestsAndSelf()
    {
        var manager = await _factory.CreateClientAsAsync("noa", "Noa123!");
        await CreateRequest(manager, Yossi, "2026-09-20");
        var dana = await _factory.CreateClientAsAsync("dana", "Dana123!");

        var requests = await dana.GetFromJsonAsync<JsonElement>("/api/leave-requests");
        var employees = await dana.GetFromJsonAsync<JsonElement>("/api/employees");

        Assert.All(requests.EnumerateArray(), r => Assert.Equal(Dana, r.GetProperty("employeeId").GetInt32()));
        Assert.Equal(Dana, Assert.Single(employees.EnumerateArray()).GetProperty("id").GetInt32());
    }

    [Fact]
    public async Task Employee_CannotCreateForAnotherEmployee()
    {
        var dana = await _factory.CreateClientAsAsync("dana", "Dana123!");

        var response = await dana.PostAsJsonAsync("/api/leave-requests",
            new { employeeId = Yossi, type = 1, startDate = "2026-10-01", endDate = "2026-10-01" });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Employee_CannotSeeAnotherBalance()
    {
        var dana = await _factory.CreateClientAsAsync("dana", "Dana123!");

        Assert.Equal(HttpStatusCode.OK, (await dana.GetAsync($"/api/employees/{Dana}/balance")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await dana.GetAsync($"/api/employees/{Yossi}/balance")).StatusCode);
    }

    private static async Task<int> CreateRequest(HttpClient client, int employeeId, string date)
    {
        var response = await client.PostAsJsonAsync("/api/leave-requests",
            new { employeeId, type = 2, startDate = date, endDate = date });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
    }
}
