import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useLoad } from '../hooks';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { errorMessage, formatDate } from '../utils';

export function UsersPage() {
  const navigate = useNavigate();
  const { data: users, error } = useLoad(() => api.users.list(), []);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      const user = await api.users.create(name.trim());
      navigate(`/users/${user.id}/workouts`);
    } catch (err) {
      setFormError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="page narrow">
      <div className="row between">
        <h1>Planer ćwiczeń</h1>
        <ThemeSwitcher />
      </div>
      <p className="muted">Wybierz użytkownika albo dodaj nowego.</p>

      {error && <div className="error">{error}</div>}

      <div className="card-grid">
        {users?.map((u) => (
          <Link key={u.id} to={`/users/${u.id}/workouts`} className="card user-card">
            <strong>{u.name}</strong>
            <span className="muted small">od {formatDate(u.createdAtUtc)}</span>
          </Link>
        ))}
      </div>
      {users && users.length === 0 && <p className="muted">Brak użytkowników.</p>}

      <form className="card" onSubmit={handleCreate}>
        <h2>Nowy użytkownik</h2>
        <div className="row">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Imię lub pseudonim"
            maxLength={60}
          />
          <button className="primary" disabled={busy || !name.trim()}>
            Dodaj
          </button>
        </div>
        {formError && <div className="error">{formError}</div>}
      </form>
    </div>
  );
}
