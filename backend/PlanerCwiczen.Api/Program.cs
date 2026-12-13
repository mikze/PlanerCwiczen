using System.Text.Json.Serialization;
using PlanerCwiczen.Api.Endpoints;
using PlanerCwiczen.Api.Storage;

var builder = WebApplication.CreateBuilder(args);

// Katalog z plikami JSON (domyślnie: <root repo>/data).
var dataDirectory = Path.GetFullPath(
    Path.Combine(builder.Environment.ContentRootPath, builder.Configuration["DataDirectory"] ?? "../../data"));
builder.Services.AddSingleton(_ => new DataStore(dataDirectory));

// Enumy jako tekst (np. "lift", "bodyWeight") – czytelne w plikach JSON.
builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(System.Text.Json.JsonNamingPolicy.CamelCase));
});

builder.Services.AddOpenApi();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://localhost:5173").AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok", dataDirectory }));
app.MapUserEndpoints();
app.MapWorkoutEndpoints();
app.MapDietEndpoints();
app.MapProgressEndpoints();
app.MapTransferEndpoints();

// Zbudowany frontend (wwwroot) serwowany z tego samego portu co API.
// Nieznane ścieżki poza /api trafiają do index.html (routing po stronie klienta).
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapFallbackToFile("index.html");

app.Logger.LogInformation("Dane przechowywane w: {DataDirectory}", dataDirectory);

app.Run();
