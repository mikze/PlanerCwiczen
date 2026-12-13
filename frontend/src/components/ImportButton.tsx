import { useState, type ChangeEvent } from 'react';
import { api } from '../api';
import type { ImportSummary } from '../types';
import { errorMessage } from '../utils';

interface Props {
  userId: string;
  onDone?: (summary: ImportSummary) => void;
}

/** Wczytuje plik eksportu JSON (plan, dieta, progres lub cała kopia) do wskazanego użytkownika. */
export function ImportButton({ userId, onDone }: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // pozwala wybrać ten sam plik ponownie
    if (!file) return;

    setBusy(true);
    setMessage(null);
    try {
      const envelope: unknown = JSON.parse(await file.text());
      const summary = await api.importFile(userId, envelope);
      setIsError(false);
      setMessage(
        `Zaimportowano: ${summary.workoutPlans} planów, ${summary.dietPlans} diet, ${summary.progressEntries} wpisów progresu.`,
      );
      onDone?.(summary);
    } catch (err) {
      setIsError(true);
      setMessage(`Import nie powiódł się: ${errorMessage(err)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="import-box">
      <label className={`btn secondary${busy ? ' disabled' : ''}`}>
        {busy ? 'Importowanie…' : 'Importuj plik JSON'}
        <input
          type="file"
          accept="application/json,.json"
          onChange={handleFile}
          disabled={busy}
          hidden
        />
      </label>
      {message && <div className={isError ? 'error' : 'success'}>{message}</div>}
    </div>
  );
}
