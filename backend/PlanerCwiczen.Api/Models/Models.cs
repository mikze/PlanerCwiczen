namespace PlanerCwiczen.Api.Models;

/// <summary>Użytkownik aplikacji.</summary>
public class AppUser
{
    public Guid Id { get; set; }
    public string Name { get; set; } = "";
    public DateTime CreatedAtUtc { get; set; }
}

/// <summary>Wszystkie dane jednego użytkownika (zapisywane w data/users/{id}.json).</summary>
public class UserData
{
    public List<WorkoutPlan> WorkoutPlans { get; set; } = new();
    public List<DietPlan> DietPlans { get; set; } = new();
    public List<ProgressEntry> Progress { get; set; } = new();
}

// ---------- Plan treningowy ----------

public class WorkoutPlan
{
    public Guid Id { get; set; }
    public string Name { get; set; } = "";
    public string? Notes { get; set; }
    public List<WorkoutDay> Days { get; set; } = new();
    public DateTime UpdatedAtUtc { get; set; }
}

public class WorkoutDay
{
    /// <summary>Np. "Dzień A – klatka i triceps".</summary>
    public string Name { get; set; } = "";
    public List<PlannedExercise> Exercises { get; set; } = new();
}

public class PlannedExercise
{
    public string Name { get; set; } = "";
    public int Sets { get; set; }
    /// <summary>Zakres powtórzeń, np. "8-10" lub "5". Używane, gdy Series jest puste.</summary>
    public string Reps { get; set; } = "8-12";
    public decimal? TargetWeightKg { get; set; }
    public int? RestSeconds { get; set; }
    public string? Notes { get; set; }
    /// <summary>
    /// Opcjonalnie: rozbicie na pojedyncze serie (każda z własnymi parametrami).
    /// Gdy niepuste, Sets = liczba serii, a Reps/TargetWeightKg/RestSeconds są tylko podsumowaniem.
    /// </summary>
    public List<PlannedSet> Series { get; set; } = new();
}

public class PlannedSet
{
    public string Reps { get; set; } = "8-12";
    public decimal? WeightKg { get; set; }
    public int? RestSeconds { get; set; }
    public string? Notes { get; set; }
}

// ---------- Dieta ----------

public class DietPlan
{
    public Guid Id { get; set; }
    public string Name { get; set; } = "";
    public string? Notes { get; set; }
    public int? TargetKcal { get; set; }
    public decimal? TargetProteinG { get; set; }
    public decimal? TargetCarbsG { get; set; }
    public decimal? TargetFatG { get; set; }
    public List<Meal> Meals { get; set; } = new();
    public DateTime UpdatedAtUtc { get; set; }
}

public class Meal
{
    public string Name { get; set; } = "";
    public List<FoodItem> Items { get; set; } = new();
}

public class FoodItem
{
    public string Name { get; set; } = "";
    public decimal Grams { get; set; }
    public decimal Kcal { get; set; }
    public decimal ProteinG { get; set; }
    public decimal CarbsG { get; set; }
    public decimal FatG { get; set; }
}

// ---------- Monitorowanie progresu ----------

public enum ProgressKind
{
    /// <summary>Wynik w ćwiczeniu (ciężar × powtórzenia).</summary>
    Lift,
    /// <summary>Masa ciała.</summary>
    BodyWeight
}

public class ProgressEntry
{
    public Guid Id { get; set; }
    public DateOnly Date { get; set; }
    public ProgressKind Kind { get; set; }
    /// <summary>Nazwa ćwiczenia (tylko dla Lift).</summary>
    public string? Exercise { get; set; }
    /// <summary>Ciężar sztangi/hantli w kg, albo masa ciała w kg dla BodyWeight.</summary>
    public decimal WeightKg { get; set; }
    public int? Reps { get; set; }
    public string? Notes { get; set; }
}

// ---------- Import / eksport ----------

/// <summary>Koperta pliku eksportu. Data zależy od Type.</summary>
public class ExportEnvelope
{
    public int FormatVersion { get; set; } = 1;
    /// <summary>workoutPlan | dietPlan | progress | full</summary>
    public string Type { get; set; } = "";
    public DateTime ExportedAtUtc { get; set; }
    public string? SourceUserName { get; set; }
    public System.Text.Json.JsonElement Data { get; set; }
}

public static class ExportTypes
{
    public const string WorkoutPlan = "workoutPlan";
    public const string DietPlan = "dietPlan";
    public const string Progress = "progress";
    public const string Full = "full";
}
