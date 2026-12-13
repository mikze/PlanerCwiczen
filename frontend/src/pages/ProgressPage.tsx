import { useMemo, useState, type FormEvent } from 'react';
import { api } from '../api';
import { LineChart, type ChartPoint } from '../components/LineChart';
import { ImportButton } from '../components/ImportButton';
import { useLoad, useUserContext } from '../hooks';
import type { ProgressKind } from '../types';
import { errorMessage, estimated1RM, round1, toNumber, todayIso } from '../utils';

interface FormState {
  kind: ProgressKind;
  date: string;
  exercise: string;
  weightKg: string;
  reps: string;
  notes: string;
}

const emptyForm = (kind: ProgressKind = 'lift'): FormState => ({
  kind,
  date: todayIso(),
  exercise: '',
  weightKg: '',
  reps: '',
  notes: '',
});

export function ProgressPage() {
  const { userId, dataVersion, bump } = useUserContext();
  const { data: entries, error } = useLoad(() => api.progress.list(userId), [userId, dataVersion]);

  const [form, setForm] = useState<FormState>(emptyForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Widok: wykres/tabela dla masy ciała albo dla wybranego ćwiczenia.
  const [view, setView] = useState<ProgressKind>('lift');
  const [exerciseFilter, setExerciseFilter] = useState('');

  const exercises = useMemo(
    () =>
      Array.from(
        new Set((entries ?? []).filter((e) => e.kind === 'lift' && e.exercise).map((e) => e.exercise!)),
      ).sort((a, b) => a.localeCompare(b, 'pl')),
    [entries],
  );

  const filtered = useMemo(() => {
    return (entries ?? [])
      .filter((e) => e.kind === view)
      .filter((e) => view === 'bodyWeight' || !exerciseFilter || e.exercise === exerciseFilter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, view, exerciseFilter]);

  // Wykres: rosnąco po dacie; dla ćwiczenia tylko gdy wybrano konkretne.
  const chartPoints: ChartPoint[] = useMemo(() => {
    if (view === 'lift' && !exerciseFilter) return [];
    return [...filtered]
      .reverse()
      .map((e) => ({ label: e.date, value: e.weightKg }));
  }, [filtered, view, exerciseFilter]);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const weight = toNumber(form.weightKg);
      if (weight === null) throw new Error('Podaj ciężar w kilogramach.');
      const isLift = form.kind === 'lift';
      await api.progress.create(userId, {
        date: form.date,
        kind: form.kind,
        exercise: isLift ? form.exercise.trim() || null : null,
        weightKg: weight,
        reps: isLift ? toNumber(form.reps) : null,
        notes: form.notes.trim() || null,
      });
      setForm((f) => ({ ...emptyForm(f.kind), date: f.date, exercise: f.exercise }));
      bump();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Usunąć ten wpis?')) return;
    try {
      await api.progress.remove(userId, id);
      bump();
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  const isLift = form.kind === 'lift';

  return (
    <div className="stack">
      <div className="grid-2">
        <form className="card" onSubmit={handleAdd}>
          <h2>Nowy wpis</h2>

          <div className="segmented" role="radiogroup" aria-label="Typ wpisu">
            <button
              type="button"
              className={isLift ? 'active' : ''}
              onClick={() => setForm((f) => ({ ...f, kind: 'lift' }))}
            >
              Ćwiczenie
            </button>
            <button
              type="button"
              className={!isLift ? 'active' : ''}
              onClick={() => setForm((f) => ({ ...f, kind: 'bodyWeight' }))}
            >
              Masa ciała
            </button>
          </div>

          <div className="grid-2">
            <label className="field">
              Data
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </label>
            <label className="field">
              {isLift ? 'Ciężar (kg)' : 'Masa ciała (kg)'}
              <input
                inputMode="decimal"
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                required
              />
            </label>
          </div>

          {isLift && (
            <div className="grid-2">
              <label className="field">
                Ćwiczenie
                <input
                  list="exercise-options"
                  value={form.exercise}
                  onChange={(e) => setForm({ ...form, exercise: e.target.value })}
                  placeholder="np. Wyciskanie sztangi"
                  required
                />
                <datalist id="exercise-options">
                  {exercises.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </label>
              <label className="field">
                Powtórzenia
                <input
                  inputMode="numeric"
                  value={form.reps}
                  onChange={(e) => setForm({ ...form, reps: e.target.value })}
                />
              </label>
            </div>
          )}

          <label className="field">
            Notatki
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </label>

          {formError && <div className="error">{formError}</div>}
          <button className="primary" disabled={saving}>
            {saving ? 'Zapisywanie…' : 'Dodaj wpis'}
          </button>
        </form>

        <div className="card">
          <h2>Widok</h2>
          <div className="row">
            <select value={view} onChange={(e) => setView(e.target.value as ProgressKind)}>
              <option value="lift">Ćwiczenia</option>
              <option value="bodyWeight">Masa ciała</option>
            </select>
            {view === 'lift' && (
              <select value={exerciseFilter} onChange={(e) => setExerciseFilter(e.target.value)}>
                <option value="">Wszystkie ćwiczenia</option>
                {exercises.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="chart-wrap">
            <LineChart points={chartPoints} unit="kg" />
          </div>
          {view === 'lift' && !exerciseFilter && (
            <p className="muted small">Wybierz ćwiczenie, żeby zobaczyć wykres.</p>
          )}
          <ImportButton userId={userId} onDone={bump} />
        </div>
      </div>

      <section className="card">
        <h2>Historia</h2>
        {error && <div className="error">{error}</div>}
        {filtered.length === 0 ? (
          <p className="muted">Brak wpisów.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  {view === 'lift' && <th>Ćwiczenie</th>}
                  <th>{view === 'lift' ? 'Ciężar (kg)' : 'Masa (kg)'}</th>
                  {view === 'lift' && <th>Powt.</th>}
                  {view === 'lift' && <th>Szac. 1RM</th>}
                  <th>Notatki</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => {
                  const rm = e.kind === 'lift' ? estimated1RM(e.weightKg, e.reps) : null;
                  return (
                    <tr key={e.id}>
                      <td>{e.date}</td>
                      {view === 'lift' && <td>{e.exercise}</td>}
                      <td>{round1(e.weightKg)}</td>
                      {view === 'lift' && <td>{e.reps ?? '–'}</td>}
                      {view === 'lift' && <td>{rm === null ? '–' : round1(rm)}</td>}
                      <td>{e.notes ?? ''}</td>
                      <td>
                        <button
                          className="danger small"
                          aria-label="Usuń wpis"
                          onClick={() => handleDelete(e.id)}
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
