import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.forgotPassword(email);
      setMsg(r.message);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="login-wrap">
      <main className="card login-card" aria-label="Forgot password">
        <h1 style={{ fontSize: 22 }}>Forgot password</h1>
        <p className="muted small">Enter your account email and we will send a reset link.</p>
        <form onSubmit={submit} className="grid">
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" className="input" type="email" autoComplete="username" required
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {msg && <p role="status" style={{ margin: 0 }}>{msg}</p>}
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
        <p className="small" style={{ marginTop: 12 }}><Link to="/login">Back to login</Link></p>
      </main>
    </div>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const email = params.get('email') || '';
  const token = params.get('token') || '';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirm) { setMsg('Passwords do not match.'); return; }
    setBusy(true);
    try {
      const r = await api.resetPassword(email, token, password);
      setMsg(r.message);
      setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="login-wrap">
      <main className="card login-card" aria-label="Reset password">
        <h1 style={{ fontSize: 22 }}>Reset password</h1>
        <p className="muted small">Choose a new password for {email || 'your account'} (minimum 8 characters).</p>
        <form onSubmit={submit} className="grid">
          <div className="field">
            <label htmlFor="password">New password</label>
            <input id="password" className="input" type="password" autoComplete="new-password" required minLength={8}
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="confirm">Confirm password</label>
            <input id="confirm" className="input" type="password" autoComplete="new-password" required minLength={8}
              value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          {msg && <p role="status" style={{ margin: 0 }}>{msg}</p>}
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Resetting…' : 'Reset password'}</button>
        </form>
        <p className="small" style={{ marginTop: 12 }}><Link to="/login">Back to login</Link></p>
      </main>
    </div>
  );
}
