import { useEffect, useMemo, useState } from 'react';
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
const PAGE_SIZE = 5;

function toDateKey(dateInput: string | Date): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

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

  const todayKey = toDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [page, setPage] = useState(1);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const signupDateKey = useMemo(
    () => (user ? toDateKey(user.createdAt) : todayKey),
    [user, todayKey],
  );

  useEffect(() => {
    if (!user) return;
    if (selectedDate < signupDateKey) {
      setSelectedDate(signupDateKey);
    }
  }, [user, signupDateKey, selectedDate]);

  useEffect(() => {
    setPage(1);
  }, [selectedDate]);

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

  const targetsByDate = useMemo(() => {
    const map = new Map<string, DailyTarget[]>();
    for (const target of targets) {
      const key = toDateKey(target.date);
      if (key < signupDateKey) continue;
      const list = map.get(key) ?? [];
      list.push(target);
      map.set(key, list);
    }
    return map;
  }, [targets, signupDateKey]);

  const selectedDayTargets = useMemo(
    () => (selectedDate >= signupDateKey ? targetsByDate.get(selectedDate) ?? [] : []),
    [targetsByDate, selectedDate, signupDateKey],
  );

  const totalPages = Math.max(1, Math.ceil(selectedDayTargets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedTargets = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return selectedDayTargets.slice(start, start + PAGE_SIZE);
  }, [selectedDayTargets, safePage]);

  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<{ dateKey: string; day: number } | null> = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ dateKey, day });
    }
    return cells;
  }, [viewMonth]);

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
    if (!user || !title.trim() || selectedDate < signupDateKey) return;
    setTargetsError(null);
    try {
      const created = await createTarget(user.id, {
        title: title.trim(),
        description: description.trim() ? description.trim() : null,
        date: selectedDate,
      });
      setTargets((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
      setPage(1);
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
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-box sidebar-prompt">
          <p>Select the day to track your tasks</p>
        </div>

        <div className="sidebar-box calendar-box">
          <div className="calendar-header">
            <button
              type="button"
              className="secondary-btn nav-btn"
              onClick={() =>
                setViewMonth(
                  (m) => new Date(m.getFullYear(), m.getMonth() - 1, 1),
                )
              }
              aria-label="Previous month"
            >
              ‹
            </button>
            <h2>
              {viewMonth.toLocaleString('default', {
                month: 'long',
                year: 'numeric',
              })}
            </h2>
            <button
              type="button"
              className="secondary-btn nav-btn"
              onClick={() =>
                setViewMonth(
                  (m) => new Date(m.getFullYear(), m.getMonth() + 1, 1),
                )
              }
              aria-label="Next month"
            >
              ›
            </button>
          </div>

          <div className="calendar-weekdays">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="calendar-grid">
            {calendarDays.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="calendar-empty" />;
              }
              const isBeforeSignup = cell.dateKey < signupDateKey;
              const isSelected = cell.dateKey === selectedDate;
              const hasTasks = (targetsByDate.get(cell.dateKey)?.length ?? 0) > 0;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  disabled={isBeforeSignup}
                  className={`calendar-day ${isSelected ? 'selected' : ''} ${
                    isBeforeSignup ? 'disabled' : ''
                  }`}
                  onClick={() => setSelectedDate(cell.dateKey)}
                >
                  <span>{cell.day}</span>
                  {hasTasks && <span className="day-dot" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="sidebar-box sidebar-brand">
          <span>Daililo</span>
        </div>
      </aside>

      <main className="main-content">
        <div className="top-bar">
          <div className="card profile-card">
            <div className="profile-info">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
            <button type="button" className="secondary-btn" onClick={handleSignOut}>
              Sign Out
            </button>
          </div>
        </div>

        <section className="card add-card">
          <h2>Add Task for {selectedDate}</h2>
          <form onSubmit={handleCreateTarget} className="form">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add a task for this day..."
              required
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optional)"
            />
            <button type="submit">Add Item</button>
          </form>
        </section>

        <section className="card task-list-card">
          <div className="task-card-header">
            <h2>Tasks ({selectedDayTargets.length})</h2>
            <span className="subtitle">{selectedDate}</span>
          </div>

          {targetsError && <p className="error">{targetsError}</p>}

          {targetsLoading ? (
            <p className="subtitle">Loading tasks...</p>
          ) : selectedDayTargets.length === 0 ? (
            <p className="subtitle">No tasks for this day yet.</p>
          ) : (
            <>
              <ul className="target-list">
                {paginatedTargets.map((target) => (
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

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    type="button"
                    className="secondary-btn"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <span className="subtitle">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="secondary-btn"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
