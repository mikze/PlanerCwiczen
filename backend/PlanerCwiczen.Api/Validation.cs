using PlanerCwiczen.Api.Models;

namespace PlanerCwiczen.Api;

/// <summary>Podstawowa walidacja danych wejściowych. Zwraca listę błędów (pusta = OK).</summary>
public static class Validation
{
    public static List<string> ValidateUserName(string? name) =>
        string.IsNullOrWhiteSpace(name) ? new() { "Nazwa użytkownika jest wymagana." } : new();

    public static List<string> ValidateWorkoutPlan(WorkoutPlan plan)
    {
        var errors = new List<string>();
        if (string.IsNullOrWhiteSpace(plan.Name)) errors.Add("Nazwa planu jest wymagana.");
        foreach (var day in plan.Days)
        {
            if (string.IsNullOrWhiteSpace(day.Name)) errors.Add("Każdy dzień planu musi mieć nazwę.");
            foreach (var ex in day.Exercises)
            {
                if (string.IsNullOrWhiteSpace(ex.Name)) errors.Add("Ćwiczenie musi mieć nazwę.");
                if (ex.Sets < 0) errors.Add($"Liczba serii dla '{ex.Name}' nie może być ujemna.");
                if (ex.TargetWeightKg < 0) errors.Add($"Ciężar dla '{ex.Name}' nie może być ujemny.");
                if (ex.RestSeconds < 0) errors.Add($"Przerwa dla '{ex.Name}' nie może być ujemna.");
            }
        }
        return errors;
    }

    public static List<string> ValidateDietPlan(DietPlan plan)
    {
        var errors = new List<string>();
        if (string.IsNullOrWhiteSpace(plan.Name)) errors.Add("Nazwa diety jest wymagana.");
        if (plan.TargetKcal < 0) errors.Add("Cel kalorii nie może być ujemny.");
        foreach (var meal in plan.Meals)
        {
            if (string.IsNullOrWhiteSpace(meal.Name)) errors.Add("Każdy posiłek musi mieć nazwę.");
            foreach (var item in meal.Items)
            {
                if (string.IsNullOrWhiteSpace(item.Name)) errors.Add("Produkt musi mieć nazwę.");
                if (item.Grams < 0 || item.Kcal < 0 || item.ProteinG < 0 || item.CarbsG < 0 || item.FatG < 0)
                    errors.Add($"Wartości dla produktu '{item.Name}' nie mogą być ujemne.");
            }
        }
        return errors;
    }

    public static List<string> ValidateProgressEntry(ProgressEntry entry)
    {
        var errors = new List<string>();
        if (entry.WeightKg < 0) errors.Add("Ciężar nie może być ujemny.");
        if (entry.Reps < 0) errors.Add("Liczba powtórzeń nie może być ujemna.");
        if (entry.Kind == ProgressKind.Lift && string.IsNullOrWhiteSpace(entry.Exercise))
            errors.Add("Dla wyniku w ćwiczeniu podaj nazwę ćwiczenia.");
        return errors;
    }
}
