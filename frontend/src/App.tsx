import { useEffect, useState } from 'react';
import {
  createTarget,
  deleteTarget,
  getTargets,
  signin,
  signup,
  updateTarget,
} from './api';
import type { DailyTarget, User } from './types';
import './App.css';

const STORAGE_KEY = 'daililo_user';

export function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as User) : null;
  });

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [targets, setTargets] = useState<DailyTarget[]>([]);
  const [targetsLoading, setTargetsLoading] = useState(false);
  const [targetsError, setTargetsError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!user) return;
    setTargetsLoading(true);
    setTargetsError(null);
    getTargets()
      .then((all) => setTargets(all.filter((t) => t.userId === user.id)))
      .catch((err: unknown) =>
        setTargetsError(err instanceof Error ? err.message : 'Failed to load targets'),
      )
      .finally(() => setTargetsLoading(false));
  }, [user]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const loggedIn =
        authMode === 'signup'
          ? await signup({ name, email, password })
          : await signin({ email, password });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(loggedIn));
      setUser(loggedIn);
      setName('');
      setEmail('');
      setPassword('');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthLoading(false);
    }
  }

  function handleSignOut() {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setTargets([]);
  }

  async function handleCreateTarget(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !title.trim()) return;
    setTargetsError(null);
    try {
      const created = await createTarget(user.id, {
        title: title.trim(),
        description: description.trim() ? description.trim() : null,
        date,
      });
      setTargets((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
    } catch (err: unknown) {
      setTargetsError(err instanceof Error ? err.message : 'Failed to create target');
    }
  }

  async function handleToggleComplete(target: DailyTarget) {
    if (!user) return;
    const nextCompleted = !target.isCompleted;
    try {
      const updated = await updateTarget(user.id, target.id, {
        isCompleted: nextCompleted,
        completedAt: nextCompleted ? new Date().toISOString() : null,
      });
      setTargets((prev) => prev.map((t) => (t.id === target.id ? updated : t)));
    } catch (err: unknown) {
      setTargetsError(err instanceof Error ? err.message : 'Failed to update target');
    }
  }

  async function handleDeleteTarget(id: string) {
    if (!user) return;
    try {
      await deleteTarget(user.id, id);
      setTargets((prev) => prev.filter((t) => t.id !== id));
    } catch (err: unknown) {
      setTargetsError(err instanceof Error ? err.message : 'Failed to delete target');
    }
  }

  if (!user) {
    return (
      <main className="container auth-container">
        <div className="card">
          <h1>Daililo</h1>
          <p className="subtitle">
            {authMode === 'signin' ? 'Sign in to your account' : 'Create a new account'}
          </p>

          <form onSubmit={handleAuthSubmit} className="form">
            {authMode === 'signup' && (
              <label>
                Name
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alice"
                  required
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alice@example.com"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </label>

            {authError && <p className="error">{authError}</p>}

            <button type="submit" disabled={authLoading}>
              {authLoading
                ? 'Please wait...'
                : authMode === 'signin'
                  ? 'Sign In'
                  : 'Sign Up'}
            </button>
          </form>

          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'));
              setAuthError(null);
            }}
          >
            {authMode === 'signin'
              ? "Don't have an account? Sign up"
              : 'Already have an account? Sign in'}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>Daililo</h1>
          <p className="subtitle">Welcome back, {user.name}</p>
        </div>
        <button type="button" className="secondary-btn" onClick={handleSignOut}>
          Sign Out
        </button>
      </header>

      <section className="card">
        <h2>New Daily Target</h2>
        <form onSubmit={handleCreateTarget} className="form">
          <div className="row">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What do you want to accomplish?"
              required
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
          />
          <button type="submit">Add Target</button>
        </form>
      </section>

      <section className="card">
        <h2>Your Targets ({targets.length})</h2>
        {targetsError && <p className="error">{targetsError}</p>}
        {targetsLoading ? (
          <p className="subtitle">Loading targets...</p>
        ) : targets.length === 0 ? (
          <p className="subtitle">No targets yet. Add one above!</p>
        ) : (
          <ul className="target-list">
            {targets.map((target) => (
              <li
                key={target.id}
                className={`target-item ${target.isCompleted ? 'completed' : ''}`}
              >
                <label className="target-check">
                  <input
                    type="checkbox"
                    checked={target.isCompleted}
                    onChange={() => handleToggleComplete(target)}
                  />
                  <div>
                    <span className="target-title">{target.title}</span>
                    {target.description && (
                      <p className="target-desc">{target.description}</p>
                    )}
                    <span className="target-date">
                      {new Date(target.date).toLocaleDateString()}
                    </span>
                  </div>
                </label>
                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => handleDeleteTarget(target.id)}
                  aria-label={`Delete ${target.title}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default App;
