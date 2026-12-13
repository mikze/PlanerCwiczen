using PlanerCwiczen.Api.Storage;

namespace PlanerCwiczen.Api.Endpoints;

public static class UserEndpoints
{
    public record CreateUserRequest(string? Name);

    public static void MapUserEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/users");

        group.MapGet("/", async (DataStore store) =>
            Results.Ok(await store.GetUsersAsync()));

        group.MapPost("/", async (CreateUserRequest request, DataStore store) =>
        {
            var errors = Validation.ValidateUserName(request.Name);
            if (errors.Count > 0) return Common.Errors(errors);

            var user = await store.AddUserAsync(request.Name!.Trim());
            return Results.Created($"/api/users/{user.Id}", user);
        });

        group.MapGet("/{userId:guid}", async (Guid userId, DataStore store) =>
            await store.GetUserAsync(userId) is { } user ? Results.Ok(user) : Results.NotFound());
    }
}
