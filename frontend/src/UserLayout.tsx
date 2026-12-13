import { useCallback, useState } from 'react';
import { Link, NavLink, Outlet, useParams } from 'react-router-dom';
import { api, exportUrl } from './api';
import { ImportButton } from './components/ImportButton';
import { useLoad, type UserContext } from './hooks';
import { ThemeSwitcher } from './components/ThemeSwitcher';

/** Wspólna ramka dla podstron jednego użytkownika: nagłówek, zakładki, kopia danych. */
export function UserLayout() {
  const { userId = '' } = useParams();
  const [dataVersion, setDataVersion] = useState(0);
  const bump = useCallback(() => setDataVersion((v) => v + 1), []);

  const { data: user, error } = useLoad(() => api.users.get(userId), [userId]);

  if (error) {
    return (
      <div className="page narrow">
        <div className="error">{error}</div>
        <Link to="/">← Wróć do listy użytkowników</Link>
      </div>
    );
  }

  const context: UserContext = { userId, dataVersion, bump };

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          Planer ćwiczeń
        </Link>
        <div className="row">
          <span className="user-name">{user?.name ?? '…'}</span>
          <ThemeSwitcher />
        </div>
      </header>

      <nav className="tabs">
        <NavLink to="workouts">Plany treningowe</NavLink>
        <NavLink to="diets">Diety</NavLink>
        <NavLink to="progress">Progres</NavLink>
      </nav>

      <main className="page">
        <div className="card backup">
          <div>
            <strong>Kopia danych</strong>
            <div className="muted small">
              Eksport całości do pliku JSON oraz import pliku (np. od innego użytkownika).
            </div>
          </div>
          <div className="row">
            <a className="btn" href={exportUrl.full(userId)} download>
              Eksportuj wszystko
            </a>
            <ImportButton userId={userId} onDone={bump} />
          </div>
        </div>

        <Outlet context={context} />
      </main>
    </div>
  );
}
