using PlanerCwiczen.Api.Models;
using PlanerCwiczen.Api.Storage;

namespace PlanerCwiczen.Api.Endpoints;

public static class WorkoutEndpoints
{
    public static void MapWorkoutEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/users/{userId:guid}/workout-plans");

        group.MapGet("/", async (Guid userId, DataStore store) =>
        {
            var data = await store.ReadUserDataAsync(userId);
            return data is null
                ? Results.NotFound()
                : Results.Ok(data.WorkoutPlans.OrderBy(p => p.Name));
        });

        group.MapGet("/{planId:guid}", async (Guid userId, Guid planId, DataStore store) =>
        {
            var data = await store.ReadUserDataAsync(userId);
            var plan = data?.WorkoutPlans.FirstOrDefault(p => p.Id == planId);
            return plan is null ? Results.NotFound() : Results.Ok(plan);
        });

        group.MapPost("/", async (Guid userId, WorkoutPlan plan, DataStore store) =>
        {
            Validation.NormalizeWorkoutPlan(plan);
            var errors = Validation.ValidateWorkoutPlan(plan);
            if (errors.Count > 0) return Common.Errors(errors);

            plan.Id = Guid.NewGuid();
            plan.UpdatedAtUtc = DateTime.UtcNow;
            var saved = await store.UpdateUserDataAsync(userId, d =>
            {
                d.WorkoutPlans.Add(plan);
                return plan;
            });
            return saved is null
                ? Results.NotFound()
                : Results.Created($"/api/users/{userId}/workout-plans/{plan.Id}", plan);
        });

        group.MapPut("/{planId:guid}", async (Guid userId, Guid planId, WorkoutPlan plan, DataStore store) =>
        {
            Validation.NormalizeWorkoutPlan(plan);
            var errors = Validation.ValidateWorkoutPlan(plan);
            if (errors.Count > 0) return Common.Errors(errors);

            var updated = await store.UpdateUserDataAsync(userId, d =>
            {
                var index = d.WorkoutPlans.FindIndex(p => p.Id == planId);
                if (index < 0) return null;
                plan.Id = planId;
                plan.UpdatedAtUtc = DateTime.UtcNow;
                d.WorkoutPlans[index] = plan;
                return plan;
            });
            return updated is null ? Results.NotFound() : Results.Ok(updated);
        });

        group.MapDelete("/{planId:guid}", async (Guid userId, Guid planId, DataStore store) =>
        {
            var removed = await store.UpdateUserDataAsync(userId, d =>
            {
                var plan = d.WorkoutPlans.FirstOrDefault(p => p.Id == planId);
                if (plan is not null) d.WorkoutPlans.Remove(plan);
                return plan;
            });
            return removed is null ? Results.NotFound() : Results.NoContent();
        });

        group.MapGet("/{planId:guid}/export", async (Guid userId, Guid planId, DataStore store) =>
        {
            var data = await store.ReadUserDataAsync(userId);
            var plan = data?.WorkoutPlans.FirstOrDefault(p => p.Id == planId);
            if (plan is null) return Results.NotFound();

            var user = await store.GetUserAsync(userId);
            return Common.ExportFile(ExportTypes.WorkoutPlan, plan, user?.Name,
                $"workout-plan-{Common.Slug(plan.Name)}");
        });
    }
}
