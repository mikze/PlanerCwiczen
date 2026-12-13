import { useState } from 'react';
import { api, exportUrl } from '../api';
import { ImportButton } from '../components/ImportButton';
import { useLoad, useUserContext } from '../hooks';
import type { DietPlan, DietPlanInput, FoodItem } from '../types';
import { errorMessage, num, round1, toNumber } from '../utils';

// ----- Model edycji -----

interface ItemDraft {
  name: string;
  grams: string;
  kcal: string;
  proteinG: string;
  carbsG: string;
  fatG: string;
}

interface MealDraft {
  name: string;
  items: ItemDraft[];
}

interface DietDraft {
  id: string | null;
  name: string;
  notes: string;
  targetKcal: string;
  targetProteinG: string;
  targetCarbsG: string;
  targetFatG: string;
  meals: MealDraft[];
}

const emptyItem = (): ItemDraft => ({
  name: '',
  grams: '100',
  kcal: '',
  proteinG: '',
  carbsG: '',
  fatG: '',
});

const emptyDiet = (): DietDraft => ({
  id: null,
  name: '',
  notes: '',
  targetKcal: '',
  targetProteinG: '',
  targetCarbsG: '',
  targetFatG: '',
  meals: [{ name: 'Śniadanie', items: [emptyItem()] }],
});

const str = (n: number | null) => (n === null ? '' : String(n));

function toDraft(diet: DietPlan): DietDraft {
  return {
    id: diet.id,
    name: diet.name,
    notes: diet.notes ?? '',
    targetKcal: str(diet.targetKcal),
    targetProteinG: str(diet.targetProteinG),
    targetCarbsG: str(diet.targetCarbsG),
    targetFatG: str(diet.targetFatG),
    meals: diet.meals.map((m) => ({
      name: m.name,
      items: m.items.map((i) => ({
        name: i.name,
        grams: String(i.grams),
        kcal: String(i.kcal),
        proteinG: String(i.proteinG),
        carbsG: String(i.carbsG),
        fatG: String(i.fatG),
      })),
    })),
  };
}

function toInput(d: DietDraft): DietPlanInput {
  return {
    name: d.name.trim(),
    notes: d.notes.trim() || null,
    targetKcal: toNumber(d.targetKcal) === null ? null : Math.round(num(d.targetKcal)),
    targetProteinG: toNumber(d.targetProteinG),
    targetCarbsG: toNumber(d.targetCarbsG),
    targetFatG: toNumber(d.targetFatG),
    meals: d.meals.map((m) => ({
      name: m.name.trim(),
      items: m.items.map(
        (i): FoodItem => ({
          name: i.name.trim(),
          grams: num(i.grams),
          kcal: num(i.kcal),
          proteinG: num(i.proteinG),
          carbsG: num(i.carbsG),
          fatG: num(i.fatG),
        }),
      ),
    })),
  };
}

function sumItems(items: ItemDraft[]) {
  return items.reduce(
    (acc, i) => ({
      kcal: acc.kcal + num(i.kcal),
      protein: acc.protein + num(i.proteinG),
      carbs: acc.carbs + num(i.carbsG),
      fat: acc.fat + num(i.fatG),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

// ----- Strona -----

export function DietsPage() {
  const { userId, dataVersion, bump } = useUserContext();
  const { data: diets, error } = useLoad(() => api.diets.list(userId), [userId, dataVersion]);

  const [draft, setDraft] = useState<DietDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const patch = (fn: (d: DietDraft) => DietDraft) => setDraft((d) => (d ? fn(d) : d));

  const updateItem = (mi: number, ii: number, change: Partial<ItemDraft>) =>
    patch((d) => ({
      ...d,
      meals: d.meals.map((m, a) =>
        a !== mi
          ? m
          : { ...m, items: m.items.map((it, b) => (b === ii ? { ...it, ...change } : it)) },
      ),
    }));

  const removeItem = (mi: number, ii: number) =>
    patch((d) => ({
      ...d,
      meals: d.meals.map((m, a) =>
        a !== mi ? m : { ...m, items: m.items.filter((_, b) => b !== ii) },
      ),
    }));

  async function handleSave() {
    if (!draft) return;
    setSaving(true);
    setFormError(null);
    try {
      const input = toInput(draft);
      const saved = draft.id
        ? await api.diets.update(userId, draft.id, input)
        : await api.diets.create(userId, input);
      setDraft(toDraft(saved));
      bump();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!draft?.id || !window.confirm(`Usunąć dietę "${draft.name}"?`)) return;
    try {
      await api.diets.remove(userId, draft.id);
      setDraft(null);
      bump();
    } catch (err) {
      setFormError(errorMessage(err));
    }
  }

  // Sumy dnia liczone na bieżąco z edytowanego draftu.
  const totals = draft
    ? draft.meals.reduce(
        (acc, m) => {
          const s = sumItems(m.items);
          return {
            kcal: acc.kcal + s.kcal,
            protein: acc.protein + s.protein,
            carbs: acc.carbs + s.carbs,
            fat: acc.fat + s.fat,
          };
        },
        { kcal: 0, protein: 0, carbs: 0, fat: 0 },
      )
    : null;

  return (
    <div className="split">
      <aside className="card">
        <div className="list-head">
          <h2>Diety</h2>
          <button className="primary small" onClick={() => setDraft(emptyDiet())}>
            + Nowa
          </button>
        </div>
        {error && <div className="error">{error}</div>}
        {diets?.length === 0 && <p className="muted">Brak diet.</p>}
        <ul className="plan-list">
          {diets?.map((d) => (
            <li key={d.id}>
              <button
                className={draft?.id === d.id ? 'active' : ''}
                onClick={() => {
                  setDraft(toDraft(d));
                  setFormError(null);
                }}
              >
                {d.name}
                <small>{d.targetKcal ? `${d.targetKcal} kcal` : `${d.meals.length} posiłków`}</small>
              </button>
            </li>
          ))}
        </ul>
        <ImportButton userId={userId} onDone={bump} />
      </aside>

      <section className="card">
        {!draft || !totals ? (
          <p className="muted">Wybierz dietę z listy albo utwórz nową.</p>
        ) : (
          <>
            <div className="row between">
              <h2>{draft.id ? 'Edycja diety' : 'Nowa dieta'}</h2>
              {draft.id && (
                <a className="btn" href={exportUrl.diet(userId, draft.id)} download>
                  Eksportuj JSON
                </a>
              )}
            </div>

            <label className="field">
              Nazwa diety
              <input
                value={draft.name}
                onChange={(e) => patch((d) => ({ ...d, name: e.target.value }))}
                placeholder="np. Redukcja 2500 kcal"
              />
            </label>

            <div className="grid-4">
              <label className="field">
                Cel kcal
                <input
                  inputMode="numeric"
                  value={draft.targetKcal}
                  onChange={(e) => patch((d) => ({ ...d, targetKcal: e.target.value }))}
                />
              </label>
              <label className="field">
                Białko (g)
                <input
                  inputMode="decimal"
                  value={draft.targetProteinG}
                  onChange={(e) => patch((d) => ({ ...d, targetProteinG: e.target.value }))}
                />
              </label>
              <label className="field">
                Węglowodany (g)
                <input
                  inputMode="decimal"
                  value={draft.targetCarbsG}
                  onChange={(e) => patch((d) => ({ ...d, targetCarbsG: e.target.value }))}
                />
              </label>
              <label className="field">
                Tłuszcz (g)
                <input
                  inputMode="decimal"
                  value={draft.targetFatG}
                  onChange={(e) => patch((d) => ({ ...d, targetFatG: e.target.value }))}
                />
              </label>
            </div>

            <div className="totals">
              <span>
                Suma: <strong>{round1(totals.kcal)} kcal</strong>
              </span>
              <span>B {round1(totals.protein)} g</span>
              <span>W {round1(totals.carbs)} g</span>
              <span>T {round1(totals.fat)} g</span>
              {draft.targetKcal && (
                <span className="muted">
                  (różnica od celu: {round1(totals.kcal - num(draft.targetKcal))} kcal)
                </span>
              )}
            </div>

            {draft.meals.map((meal, mi) => {
              const s = sumItems(meal.items);
              return (
                <div className="day" key={mi}>
                  <div className="row between">
                    <input
                      className="day-name"
                      value={meal.name}
                      aria-label="Nazwa posiłku"
                      onChange={(e) =>
                        patch((d) => ({
                          ...d,
                          meals: d.meals.map((m, a) => (a === mi ? { ...m, name: e.target.value } : m)),
                        }))
                      }
                    />
                    <span className="muted small">
                      {round1(s.kcal)} kcal · B {round1(s.protein)} · W {round1(s.carbs)} · T{' '}
                      {round1(s.fat)}
                    </span>
                    <button
                      className="danger small"
                      onClick={() =>
                        patch((d) => ({ ...d, meals: d.meals.filter((_, a) => a !== mi) }))
                      }
                    >
                      Usuń posiłek
                    </button>
                  </div>

                  <div className="table-wrap">
                    <table className="diet-table">
                      <thead>
                        <tr>
                          <th>Produkt</th>
                          <th>Gramy</th>
                          <th>kcal</th>
                          <th>Białko</th>
                          <th>Węgle</th>
                          <th>Tłuszcz</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {meal.items.map((it, ii) => (
                          <tr key={ii}>
                            <td>
                              <input
                                value={it.name}
                                onChange={(e) => updateItem(mi, ii, { name: e.target.value })}
                              />
                            </td>
                            {(['grams', 'kcal', 'proteinG', 'carbsG', 'fatG'] as const).map((field) => (
                              <td key={field}>
                                <input
                                  className="narrow-input"
                                  inputMode="decimal"
                                  value={it[field]}
                                  onChange={(e) => updateItem(mi, ii, { [field]: e.target.value })}
                                />
                              </td>
                            ))}
                            <td>
                              <button
                                className="danger small"
                                aria-label="Usuń produkt"
                                onClick={() => removeItem(mi, ii)}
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
                      patch((d) => ({
                        ...d,
                        meals: d.meals.map((m, a) =>
                          a === mi ? { ...m, items: [...m.items, emptyItem()] } : m,
                        ),
                      }))
                    }
                  >
                    + Produkt
                  </button>
                </div>
              );
            })}

            <button
              onClick={() =>
                patch((d) => ({
                  ...d,
                  meals: [...d.meals, { name: `Posiłek ${d.meals.length + 1}`, items: [emptyItem()] }],
                }))
              }
            >
              + Posiłek
            </button>

            {formError && <div className="error">{formError}</div>}

            <div className="row actions">
              <button className="primary" disabled={saving || !draft.name.trim()} onClick={handleSave}>
                {saving ? 'Zapisywanie…' : 'Zapisz'}
              </button>
              {draft.id && (
                <button className="danger" onClick={handleDelete}>
                  Usuń dietę
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
