export type Theme = 'light' | 'dark' | 'grey';

export const THEMES: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Jasny' },
  { value: 'dark', label: 'Ciemny' },
  { value: 'grey', label: 'Szary' },
];

const STORAGE_KEY = 'planer-theme';

export function getSavedTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'dark' || saved === 'grey' ? saved : 'light';
  } catch {
    return 'light';
  }
}

/** Ustawia motyw na <html> (zmienne CSS w styles.css) i zapamiętuje wybór. */
export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // brak dostępu do localStorage – motyw działa tylko w tej sesji
  }
}
