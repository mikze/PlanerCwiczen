import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';

/** Ładuje dane i przeładowuje je, gdy zmienią się deps. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    load()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error };
}

/** Kontekst przekazywany z UserLayout do podstron. */
export interface UserContext {
  userId: string;
  /** Rośnie po każdej zmianie danych – podstrony przeładowują listy. */
  dataVersion: number;
  bump: () => void;
}

export function useUserContext() {
  return useOutletContext<UserContext>();
}

export function useBumpCounter() {
  const [dataVersion, setDataVersion] = useState(0);
  const bump = useCallback(() => setDataVersion((v) => v + 1), []);
  return { dataVersion, bump };
}
