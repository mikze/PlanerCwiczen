using PlanerCwiczen.Api.Models;
using PlanerCwiczen.Api.Storage;

namespace PlanerCwiczen.Api.Endpoints;

public static class DietEndpoints
{
    public static void MapDietEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/users/{userId:guid}/diet-plans");

        group.MapGet("/", async (Guid userId, DataStore store) =>
        {
            var data = await store.ReadUserDataAsync(userId);
            return data is null
                ? Results.NotFound()
                : Results.Ok(data.DietPlans.OrderBy(p => p.Name));
        });

        group.MapGet("/{planId:guid}", async (Guid userId, Guid planId, DataStore store) =>
        {
            var data = await store.ReadUserDataAsync(userId);
            var plan = data?.DietPlans.FirstOrDefault(p => p.Id == planId);
            return plan is null ? Results.NotFound() : Results.Ok(plan);
        });

        group.MapPost("/", async (Guid userId, DietPlan plan, DataStore store) =>
        {
            var errors = Validation.ValidateDietPlan(plan);
            if (errors.Count > 0) return Common.Errors(errors);

            plan.Id = Guid.NewGuid();
            plan.UpdatedAtUtc = DateTime.UtcNow;
            var saved = await store.UpdateUserDataAsync(userId, d =>
            {
                d.DietPlans.Add(plan);
                return plan;
            });
            return saved is null
                ? Results.NotFound()
                : Results.Created($"/api/users/{userId}/diet-plans/{plan.Id}", plan);
        });

        group.MapPut("/{planId:guid}", async (Guid userId, Guid planId, DietPlan plan, DataStore store) =>
        {
            var errors = Validation.ValidateDietPlan(plan);
            if (errors.Count > 0) return Common.Errors(errors);

            var updated = await store.UpdateUserDataAsync(userId, d =>
            {
                var index = d.DietPlans.FindIndex(p => p.Id == planId);
                if (index < 0) return null;
                plan.Id = planId;
                plan.UpdatedAtUtc = DateTime.UtcNow;
                d.DietPlans[index] = plan;
                return plan;
            });
            return updated is null ? Results.NotFound() : Results.Ok(updated);
        });

        group.MapDelete("/{planId:guid}", async (Guid userId, Guid planId, DataStore store) =>
        {
            var removed = await store.UpdateUserDataAsync(userId, d =>
            {
                var plan = d.DietPlans.FirstOrDefault(p => p.Id == planId);
                if (plan is not null) d.DietPlans.Remove(plan);
                return plan;
            });
            return removed is null ? Results.NotFound() : Results.NoContent();
        });

        group.MapGet("/{planId:guid}/export", async (Guid userId, Guid planId, DataStore store) =>
        {
            var data = await store.ReadUserDataAsync(userId);
            var plan = data?.DietPlans.FirstOrDefault(p => p.Id == planId);
            if (plan is null) return Results.NotFound();

            var user = await store.GetUserAsync(userId);
            return Common.ExportFile(ExportTypes.DietPlan, plan, user?.Name,
                $"diet-plan-{Common.Slug(plan.Name)}");
        });
    }
}
