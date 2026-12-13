/** Pusty tekst → null, inaczej liczba (lub null, gdy to nie liczba). */
export function toNumber(text: string): number | null {
  const trimmed = text.trim().replace(',', '.');
  if (trimmed === '') return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

/** Liczba z pola tekstowego; puste/niepoprawne → 0. */
export function num(text: string): number {
  return toNumber(text) ?? 0;
}

export function round1(n: number): string {
  return (Math.round(n * 10) / 10).toString();
}

/** Szacowany ciężar maksymalny (wzór Epleya). */
export function estimated1RM(weightKg: number, reps: number | null): number | null {
  if (!reps || reps < 1) return null;
  return reps === 1 ? weightKg : weightKg * (1 + reps / 30);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pl-PL');
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
