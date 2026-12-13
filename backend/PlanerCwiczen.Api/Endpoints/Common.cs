using System.Text.Json;
using System.Text.RegularExpressions;
using PlanerCwiczen.Api.Models;
using PlanerCwiczen.Api.Storage;

namespace PlanerCwiczen.Api.Endpoints;

public static class Common
{
    /// <summary>Pakuje dane do koperty eksportu i zwraca plik JSON do pobrania.</summary>
    public static IResult ExportFile<T>(string type, T data, string? sourceUserName, string fileName)
    {
        var envelope = new ExportEnvelope
        {
            FormatVersion = 1,
            Type = type,
            ExportedAtUtc = DateTime.UtcNow,
            SourceUserName = sourceUserName,
            Data = JsonSerializer.SerializeToElement(data, DataStore.JsonOptions)
        };
        var bytes = JsonSerializer.SerializeToUtf8Bytes(envelope, DataStore.JsonOptions);
        return Results.File(bytes, "application/json", $"{fileName}.json");
    }

    public static string Slug(string? text)
    {
        var slug = Regex.Replace(text ?? "", "[^A-Za-z0-9]+", "-").Trim('-').ToLowerInvariant();
        return slug.Length == 0 ? "export" : slug;
    }

    public static IResult Errors(List<string> errors) => Results.BadRequest(new { errors });
}

public record ImportSummary(int WorkoutPlans, int DietPlans, int ProgressEntries);
