import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { envDemo } from '../api/client';
import { useApp } from '../hooks/app';

const DEMO_ACCOUNTS = [
  ['admin@itsm.local', 'Admin'],
  ['lead@itsm.local', 'Team lead'],
  ['agent@itsm.local', 'Agent'],
  ['user@itsm.local', 'End user'],
] as const;

export default function Login() {
  const { login, exploreDemo, theme, toggleTheme } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const go = () => navigate(from, { replace: true });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      go();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  };
  const demo = async (em?: string) => {
    setBusy(true);
    setError('');
    try {
      await exploreDemo(em);
      go();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <main className="card login-card" aria-label="Login">
        <div className="spread">
          <div className="brand" style={{ padding: 0 }}>
            <span className="brand-mark" aria-hidden="true">
              N
            </span>
            <span>
              <b>NorthDesk ITSM</b>
              <span>Incidents · Requests · SLA · Knowledge</span>
            </span>
          </div>
          <button className="btn ghost small" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
        <h1 style={{ fontSize: 22 }}>Login</h1>
        <form onSubmit={submit} className="grid">
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" style={{ color: 'var(--danger)', margin: 0 }}>
              {error}
            </p>
          )}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Logging in…' : 'Login'}
          </button>
        </form>
        <p className="small" style={{ marginTop: 12 }}>
          <Link to="/forgot-password">Forgot password?</Link>
        </p>
        {envDemo && (
          <>
            <hr style={{ borderColor: 'var(--border)', margin: '20px 0' }} />
        <p className="muted small" style={{ marginTop: 0 }}>
          No backend handy? Explore the full product on seeded demo data (about 200 tickets). Demo password is{' '}
          <code>password</code>.
        </p>
        <button className="btn secondary" style={{ width: '100%' }} disabled={busy} onClick={() => demo()}>
          Explore demo
        </button>
        <div className="chip-row" style={{ marginTop: 12 }} aria-label="Demo accounts by role">
          {DEMO_ACCOUNTS.map(([em, label]) => (
            <button key={em} className="btn ghost small" disabled={busy} onClick={() => demo(em)}>
              {label}
            </button>
          ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
