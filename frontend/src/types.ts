// Typy odpowiadają modelom backendu (camelCase, enumy jako tekst).

export interface AppUser {
  id: string;
  name: string;
  createdAtUtc: string;
}

// ----- Plan treningowy -----

export interface PlannedSet {
  reps: string;
  weightKg: number | null;
  restSeconds: number | null;
  notes: string | null;
}

export interface PlannedExercise {
  name: string;
  sets: number;
  reps: string;
  targetWeightKg: number | null;
  restSeconds: number | null;
  notes: string | null;
  /** Pusta lista = ćwiczenie bez rozbicia na serie. */
  series: PlannedSet[];
}

export interface WorkoutDay {
  name: string;
  exercises: PlannedExercise[];
}

export interface WorkoutPlan {
  id: string;
  name: string;
  notes: string | null;
  days: WorkoutDay[];
  updatedAtUtc: string;
}

export type WorkoutPlanInput = Omit<WorkoutPlan, 'id' | 'updatedAtUtc'>;

// ----- Dieta -----

export interface FoodItem {
  name: string;
  grams: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface Meal {
  name: string;
  items: FoodItem[];
}

export interface DietPlan {
  id: string;
  name: string;
  notes: string | null;
  targetKcal: number | null;
  targetProteinG: number | null;
  targetCarbsG: number | null;
  targetFatG: number | null;
  meals: Meal[];
  updatedAtUtc: string;
}

export type DietPlanInput = Omit<DietPlan, 'id' | 'updatedAtUtc'>;

// ----- Progres -----

export type ProgressKind = 'lift' | 'bodyWeight';

export interface ProgressEntry {
  id: string;
  date: string; // yyyy-mm-dd
  kind: ProgressKind;
  exercise: string | null;
  weightKg: number;
  reps: number | null;
  notes: string | null;
}

export type ProgressEntryInput = Omit<ProgressEntry, 'id'>;

// ----- Import / eksport -----

export interface ExportEnvelope {
  formatVersion: number;
  type: 'workoutPlan' | 'dietPlan' | 'progress' | 'full';
  exportedAtUtc: string;
  sourceUserName: string | null;
  data: unknown;
}

export interface ImportSummary {
  workoutPlans: number;
  dietPlans: number;
  progressEntries: number;
}
