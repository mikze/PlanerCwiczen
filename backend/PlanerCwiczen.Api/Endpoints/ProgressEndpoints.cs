using PlanerCwiczen.Api.Models;
using PlanerCwiczen.Api.Storage;

namespace PlanerCwiczen.Api.Endpoints;

public static class ProgressEndpoints
{
    public static void MapProgressEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/users/{userId:guid}/progress");

        // GET /api/users/{id}/progress?kind=lift|bodyWeight&exercise=Wyciskanie
        group.MapGet("/", async (Guid userId, string? kind, string? exercise, DataStore store) =>
        {
            var data = await store.ReadUserDataAsync(userId);
            if (data is null) return Results.NotFound();

            IEnumerable<ProgressEntry> entries = data.Progress;
            if (!string.IsNullOrWhiteSpace(kind) &&
                Enum.TryParse<ProgressKind>(kind, ignoreCase: true, out var parsedKind))
            {
                entries = entries.Where(e => e.Kind == parsedKind);
            }
            if (!string.IsNullOrWhiteSpace(exercise))
            {
                entries = entries.Where(e =>
                    string.Equals(e.Exercise, exercise, StringComparison.OrdinalIgnoreCase));
            }

            return Results.Ok(entries.OrderByDescending(e => e.Date).ThenBy(e => e.Exercise));
        });

        group.MapPost("/", async (Guid userId, ProgressEntry entry, DataStore store) =>
        {
            var errors = Validation.ValidateProgressEntry(entry);
            if (errors.Count > 0) return Common.Errors(errors);

            entry.Id = Guid.NewGuid();
            if (entry.Kind == ProgressKind.BodyWeight) entry.Exercise = null;

            var saved = await store.UpdateUserDataAsync(userId, d =>
            {
                d.Progress.Add(entry);
                return entry;
            });
            return saved is null
                ? Results.NotFound()
                : Results.Created($"/api/users/{userId}/progress/{entry.Id}", entry);
        });

        group.MapPut("/{entryId:guid}", async (Guid userId, Guid entryId, ProgressEntry entry, DataStore store) =>
        {
            var errors = Validation.ValidateProgressEntry(entry);
            if (errors.Count > 0) return Common.Errors(errors);

            var updated = await store.UpdateUserDataAsync(userId, d =>
            {
                var index = d.Progress.FindIndex(e => e.Id == entryId);
                if (index < 0) return null;
                entry.Id = entryId;
                if (entry.Kind == ProgressKind.BodyWeight) entry.Exercise = null;
                d.Progress[index] = entry;
                return entry;
            });
            return updated is null ? Results.NotFound() : Results.Ok(updated);
        });

        group.MapDelete("/{entryId:guid}", async (Guid userId, Guid entryId, DataStore store) =>
        {
            var removed = await store.UpdateUserDataAsync(userId, d =>
            {
                var entry = d.Progress.FirstOrDefault(e => e.Id == entryId);
                if (entry is not null) d.Progress.Remove(entry);
                return entry;
            });
            return removed is null ? Results.NotFound() : Results.NoContent();
        });
    }
}
