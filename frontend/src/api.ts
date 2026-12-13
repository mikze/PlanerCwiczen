import type {
  AppUser,
  DietPlan,
  DietPlanInput,
  ImportSummary,
  ProgressEntry,
  ProgressEntryInput,
  ProgressKind,
  WorkoutPlan,
  WorkoutPlanInput,
} from './types';

const BASE = '/api';

export class ApiError extends Error {}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message = Array.isArray(data?.errors)
      ? data.errors.join(' ')
      : `Błąd serwera (${res.status}).`;
    throw new ApiError(message);
  }
  return data as T;
}

const u = (userId: string) => `/users/${userId}`;

export const api = {
  users: {
    list: () => request<AppUser[]>('GET', '/users'),
    get: (userId: string) => request<AppUser>('GET', u(userId)),
    create: (name: string) => request<AppUser>('POST', '/users', { name }),
  },

  workouts: {
    list: (userId: string) => request<WorkoutPlan[]>('GET', `${u(userId)}/workout-plans`),
    create: (userId: string, plan: WorkoutPlanInput) =>
      request<WorkoutPlan>('POST', `${u(userId)}/workout-plans`, plan),
    update: (userId: string, planId: string, plan: WorkoutPlanInput) =>
      request<WorkoutPlan>('PUT', `${u(userId)}/workout-plans/${planId}`, plan),
    remove: (userId: string, planId: string) =>
      request<void>('DELETE', `${u(userId)}/workout-plans/${planId}`),
  },

  diets: {
    list: (userId: string) => request<DietPlan[]>('GET', `${u(userId)}/diet-plans`),
    create: (userId: string, plan: DietPlanInput) =>
      request<DietPlan>('POST', `${u(userId)}/diet-plans`, plan),
    update: (userId: string, planId: string, plan: DietPlanInput) =>
      request<DietPlan>('PUT', `${u(userId)}/diet-plans/${planId}`, plan),
    remove: (userId: string, planId: string) =>
      request<void>('DELETE', `${u(userId)}/diet-plans/${planId}`),
  },

  progress: {
    list: (userId: string, kind?: ProgressKind) =>
      request<ProgressEntry[]>(
        'GET',
        `${u(userId)}/progress${kind ? `?kind=${kind}` : ''}`,
      ),
    create: (userId: string, entry: ProgressEntryInput) =>
      request<ProgressEntry>('POST', `${u(userId)}/progress`, entry),
    update: (userId: string, entryId: string, entry: ProgressEntryInput) =>
      request<ProgressEntry>('PUT', `${u(userId)}/progress/${entryId}`, entry),
    remove: (userId: string, entryId: string) =>
      request<void>('DELETE', `${u(userId)}/progress/${entryId}`),
  },

  /** Przyjmuje zawartość pliku eksportu (koperta z polem type). */
  importFile: (userId: string, envelope: unknown) =>
    request<ImportSummary>('POST', `${u(userId)}/import`, envelope),
};

// Adresy do pobrania plików eksportu (link z atrybutem download).
export const exportUrl = {
  workout: (userId: string, planId: string) =>
    `${BASE}${u(userId)}/workout-plans/${planId}/export`,
  diet: (userId: string, planId: string) => `${BASE}${u(userId)}/diet-plans/${planId}/export`,
  full: (userId: string) => `${BASE}${u(userId)}/export`,
};
