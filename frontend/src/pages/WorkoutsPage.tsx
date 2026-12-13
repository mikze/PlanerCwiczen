import { useState } from 'react';
import { api, exportUrl } from '../api';
import { ImportButton } from '../components/ImportButton';
import { useLoad, useUserContext } from '../hooks';
import type { WorkoutPlan, WorkoutPlanInput } from '../types';
import { errorMessage, num, toNumber } from '../utils';

// ----- Model edycji (wartości tekstowe z inputów) -----

interface ExerciseDraft {
  name: string;
  sets: string;
  reps: string;
  targetWeightKg: string;
  restSeconds: string;
  notes: string;
}

interface DayDraft {
  name: string;
  exercises: ExerciseDraft[];
}

interface PlanDraft {
  id: string | null;
  name: string;
  notes: string;
  days: DayDraft[];
}

const emptyExercise = (): ExerciseDraft => ({
  name: '',
  sets: '3',
  reps: '8-12',
  targetWeightKg: '',
  restSeconds: '',
  notes: '',
});

const emptyPlan = (): PlanDraft => ({
  id: null,
  name: '',
  notes: '',
  days: [{ name: 'Dzień A', exercises: [emptyExercise()] }],
});

function toDraft(plan: WorkoutPlan): PlanDraft {
  return {
    id: plan.id,
    name: plan.name,
    notes: plan.notes ?? '',
    days: plan.days.map((day) => ({
      name: day.name,
      exercises: day.exercises.map((ex) => ({
        name: ex.name,
        sets: String(ex.sets),
        reps: ex.reps,
        targetWeightKg: ex.targetWeightKg?.toString() ?? '',
        restSeconds: ex.restSeconds?.toString() ?? '',
        notes: ex.notes ?? '',
      })),
    })),
  };
}

function toInput(draft: PlanDraft): WorkoutPlanInput {
  return {
    name: draft.name.trim(),
    notes: draft.notes.trim() || null,
    days: draft.days.map((day) => ({
      name: day.name.trim(),
      exercises: day.exercises.map((ex) => ({
        name: ex.name.trim(),
        sets: Math.trunc(num(ex.sets)),
        reps: ex.reps.trim() || '1',
        targetWeightKg: toNumber(ex.targetWeightKg),
        restSeconds: toNumber(ex.restSeconds) === null ? null : Math.trunc(num(ex.restSeconds)),
        notes: ex.notes.trim() || null,
      })),
    })),
  };
}

// ----- Strona -----

export function WorkoutsPage() {
  const { userId, dataVersion, bump } = useUserContext();
  const { data: plans, error } = useLoad(() => api.workouts.list(userId), [userId, dataVersion]);

  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const patch = (fn: (d: PlanDraft) => PlanDraft) => setDraft((d) => (d ? fn(d) : d));

  const updateDay = (di: number, change: Partial<DayDraft>) =>
    patch((d) => ({ ...d, days: d.days.map((day, i) => (i === di ? { ...day, ...change } : day)) }));

  const updateExercise = (di: number, ei: number, change: Partial<ExerciseDraft>) =>
    patch((d) => ({
      ...d,
      days: d.days.map((day, i) =>
        i !== di
          ? day
          : {
              ...day,
              exercises: day.exercises.map((ex, j) => (j === ei ? { ...ex, ...change } : ex)),
            },
      ),
    }));

  async function handleSave() {
    if (!draft) return;
    setSaving(true);
    setFormError(null);
    try {
      const input = toInput(draft);
      const saved = draft.id
        ? await api.workouts.update(userId, draft.id, input)
        : await api.workouts.create(userId, input);
      setDraft(toDraft(saved));
      bump();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!draft?.id || !window.confirm(`Usunąć plan "${draft.name}"?`)) return;
    try {
      await api.workouts.remove(userId, draft.id);
      setDraft(null);
      bump();
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  return (
    <div className="split">
      <aside className="card">
        <div className="list-head">
          <h2>Plany</h2>
          <button className="primary small" onClick={() => setDraft(emptyPlan())}>
            + Nowy
          </button>
        </div>
        {error && <div className="error">{error}</div>}
        {plans?.length === 0 && <p className="muted">Brak planów.</p>}
        <ul className="plan-list">
          {plans?.map((p) => (
            <li key={p.id}>
              <button
                className={draft?.id === p.id ? 'active' : ''}
                onClick={() => {
                  setDraft(toDraft(p));
                  setFormError(null);
                }}
              >
                {p.name}
                <small>{p.days.length} dni</small>
              </button>
            </li>
          ))}
        </ul>
        <ImportButton userId={userId} onDone={bump} />
      </aside>

      <section className="card">
        {!draft ? (
          <p className="muted">Wybierz plan z listy albo utwórz nowy.</p>
        ) : (
          <>
            <div className="row between">
              <h2>{draft.id ? 'Edycja planu' : 'Nowy plan'}</h2>
              {draft.id && (
                <a className="btn" href={exportUrl.workout(userId, draft.id)} download>
                  Eksportuj JSON
                </a>
              )}
            </div>

            <label className="field">
              Nazwa planu
              <input
                value={draft.name}
                onChange={(e) => patch((d) => ({ ...d, name: e.target.value }))}
                placeholder="np. Push/Pull/Legs"
              />
            </label>
            <label className="field">
              Notatki
              <textarea
                value={draft.notes}
                onChange={(e) => patch((d) => ({ ...d, notes: e.target.value }))}
                rows={2}
              />
            </label>

            {draft.days.map((day, di) => (
              <div className="day" key={di}>
                <div className="row between">
                  <input
                    className="day-name"
                    value={day.name}
                    onChange={(e) => updateDay(di, { name: e.target.value })}
                    aria-label="Nazwa dnia"
                  />
                  <button
                    className="danger small"
                    onClick={() => patch((d) => ({ ...d, days: d.days.filter((_, i) => i !== di) }))}
                  >
                    Usuń dzień
                  </button>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Ćwiczenie</th>
                        <th>Serie</th>
                        <th>Powtórzenia</th>
                        <th>Ciężar (kg)</th>
                        <th>Przerwa (s)</th>
                        <th>Uwagi</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {day.exercises.map((ex, ei) => (
                        <tr key={ei}>
                          <td>
                            <input
                              value={ex.name}
                              onChange={(e) => updateExercise(di, ei, { name: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              className="narrow-input"
                              inputMode="numeric"
                              value={ex.sets}
                              onChange={(e) => updateExercise(di, ei, { sets: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              className="narrow-input"
                              value={ex.reps}
                              onChange={(e) => updateExercise(di, ei, { reps: e.target.value })}
                            />
                          </td>
                          <td>
                            <input
                              className="narrow-input"
                              inputMode="decimal"
                              value={ex.targetWeightKg}
                              onChange={(e) =>
                                updateExercise(di, ei, { targetWeightKg: e.target.value })
                              }
                            />
                          </td>
                          <td>
                            <input
                              className="narrow-input"
                              inputMode="numeric"
                              value={ex.restSeconds}
                              onChange={(e) =>
                                updateExercise(di, ei, { restSeconds: e.target.value })
                              }
                            />
                          </td>
                          <td>
                            <input
                              value={ex.notes}
                              onChange={(e) => updateExercise(di, ei, { notes: e.target.value })}
                            />
                          </td>
                          <td>
                            <button
                              className="danger small"
                              aria-label="Usuń ćwiczenie"
                              onClick={() =>
                                patch((d) => ({
                                  ...d,
                                  days: d.days.map((dd, i) =>
                                    i !== di
                                      ? dd
                                      : { ...dd, exercises: dd.exercises.filter((_, j) => j !== ei) },
                                  ),
                                }))
                              }
                            >
                              ×
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  className="small"
                  onClick={() =>
                    updateDay(di, { exercises: [...day.exercises, emptyExercise()] })
                  }
                >
                  + Ćwiczenie
                </button>
              </div>
            ))}

            <button
              onClick={() =>
                patch((d) => ({ ...d, days: [...d.days, { name: `Dzień ${d.days.length + 1}`, exercises: [emptyExercise()] }] }))
              }
            >
              + Dzień
            </button>

            {formError && <div className="error">{formError}</div>}

            <div className="row actions">
              <button className="primary" disabled={saving || !draft.name.trim()} onClick={handleSave}>
                {saving ? 'Zapisywanie…' : 'Zapisz'}
              </button>
              {draft.id && (
                <button className="danger" onClick={handleDelete}>
                  Usuń plan
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
