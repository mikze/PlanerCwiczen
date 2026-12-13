using System.Text.Json;
using PlanerCwiczen.Api.Models;
using PlanerCwiczen.Api.Storage;

namespace PlanerCwiczen.Api.Endpoints;

/// <summary>
/// Eksport i import danych. Plik eksportu (koperta ExportEnvelope) można pobrać z jednego
/// użytkownika i zaimportować do innego. Przy imporcie każdy element dostaje nowe Id,
/// więc import nie nadpisuje istniejących danych.
/// </summary>
public static class TransferEndpoints
{
    public static void MapTransferEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/users/{userId:guid}");

        // Pełna kopia zapasowa wszystkich danych użytkownika.
        group.MapGet("/export", async (Guid userId, DataStore store) =>
        {
            var data = await store.ReadUserDataAsync(userId);
            if (data is null) return Results.NotFound();

            var user = await store.GetUserAsync(userId);
            return Common.ExportFile(ExportTypes.Full, data, user?.Name,
                $"backup-{Common.Slug(user?.Name)}");
        });

        // Import dowolnego pliku eksportu (typ wykrywany z koperty).
        group.MapPost("/import", async (Guid userId, ExportEnvelope envelope, DataStore store) =>
        {
            if (envelope.FormatVersion != 1)
                return Common.Errors(new() { $"Nieobsługiwana wersja formatu: {envelope.FormatVersion}." });

            if (envelope.Data.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null)
                return Common.Errors(new() { "Brak danych do zaimportowania." });

            // Parsowanie i walidacja przed zablokowaniem magazynu.
            UserData incoming;
            try
            {
                incoming = ParseIncoming(envelope);
            }
            catch (JsonException ex)
            {
                return Common.Errors(new() { $"Niepoprawny format danych: {ex.Message}" });
            }
            catch (NotSupportedException)
            {
                return Common.Errors(new() { $"Nieznany typ eksportu: {envelope.Type}." });
            }

            var errors = new List<string>();
            incoming.WorkoutPlans.ForEach(Validation.NormalizeWorkoutPlan);
            incoming.WorkoutPlans.ForEach(p => errors.AddRange(Validation.ValidateWorkoutPlan(p)));
            incoming.DietPlans.ForEach(p => errors.AddRange(Validation.ValidateDietPlan(p)));
            incoming.Progress.ForEach(p => errors.AddRange(Validation.ValidateProgressEntry(p)));
            if (errors.Count > 0) return Common.Errors(errors);

            var summary = await store.UpdateUserDataAsync(userId, d =>
            {
                var now = DateTime.UtcNow;
                foreach (var plan in incoming.WorkoutPlans)
                {
                    plan.Id = Guid.NewGuid();
                    plan.UpdatedAtUtc = now;
                    d.WorkoutPlans.Add(plan);
                }
                foreach (var plan in incoming.DietPlans)
                {
                    plan.Id = Guid.NewGuid();
                    plan.UpdatedAtUtc = now;
                    d.DietPlans.Add(plan);
                }
                foreach (var entry in incoming.Progress)
                {
                    entry.Id = Guid.NewGuid();
                    d.Progress.Add(entry);
                }
                return new ImportSummary(incoming.WorkoutPlans.Count, incoming.DietPlans.Count,
                    incoming.Progress.Count);
            });

            return summary is null ? Results.NotFound() : Results.Ok(summary);
        });
    }

    private static UserData ParseIncoming(ExportEnvelope envelope)
    {
        var options = DataStore.JsonOptions;
        var data = new UserData();
        switch (envelope.Type)
        {
            case ExportTypes.WorkoutPlan:
                data.WorkoutPlans.Add(envelope.Data.Deserialize<WorkoutPlan>(options)
                    ?? throw new JsonException("Pusty plan treningowy."));
                break;
            case ExportTypes.DietPlan:
                data.DietPlans.Add(envelope.Data.Deserialize<DietPlan>(options)
                    ?? throw new JsonException("Pusta dieta."));
                break;
            case ExportTypes.Progress:
                data.Progress.AddRange(envelope.Data.Deserialize<List<ProgressEntry>>(options)
                    ?? new List<ProgressEntry>());
                break;
            case ExportTypes.Full:
                var full = envelope.Data.Deserialize<UserData>(options)
                    ?? throw new JsonException("Pusta kopia zapasowa.");
                data.WorkoutPlans.AddRange(full.WorkoutPlans);
                data.DietPlans.AddRange(full.DietPlans);
                data.Progress.AddRange(full.Progress);
                break;
            default:
                throw new NotSupportedException();
        }
        return data;
    }
}
