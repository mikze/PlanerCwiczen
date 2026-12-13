import { useState, type ChangeEvent } from 'react';
import { THEMES, applyTheme, getSavedTheme, type Theme } from '../theme';

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>(getSavedTheme);

  function handleChange(e: ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as Theme;
    setTheme(next);
    applyTheme(next);
  }

  return (
    <label className="theme-switcher">
      <span className="small">Motyw</span>
      <select value={theme} onChange={handleChange} aria-label="Motyw kolorystyczny">
        {THEMES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  );
}
