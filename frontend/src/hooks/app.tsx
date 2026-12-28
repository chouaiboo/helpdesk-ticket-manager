import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, isDemo, setSession, storedUser } from '../api/client';
import type { UserRef } from '../types';

interface Toast {
  id: number;
  msg: string;
  kind: 'ok' | 'error';
}
interface AppState {
  user: UserRef | null;
  demo: boolean;
  theme: 'light' | 'dark';
  login: (email: string, pw: string) => Promise<void>;
  exploreDemo: (email?: string) => Promise<void>;
  logout: () => Promise<void>;
  toggleTheme: () => void;
  toast: (msg: string, kind?: 'ok' | 'error') => void;
}
const Ctx = createContext<AppState | null>(null);
export const useApp = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside provider');
  return v;
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserRef | null>(() => storedUser());
  const [demo, setDemoState] = useState(() => isDemo());
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () =>
      (localStorage.getItem('northdesk_theme') as 'light' | 'dark') ||
      (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  );
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('northdesk_theme', theme);
  }, [theme]);

  const toast = useCallback((msg: string, kind: 'ok' | 'error' = 'ok') => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const finish = (token: string, u: UserRef) => {
    setSession(token, u);
    setUser(u);
    setDemoState(isDemo());
  };
  const value: AppState = {
    user,
    demo,
    theme,
    toast,
    login: async (email, pw) => {
      const r = await api.login(email, pw);
      finish(r.token, r.user);
    },
    exploreDemo: async (email) => {
      const r = await api.exploreDemo(email);
      finish(r.token, r.user);
    },
    logout: async () => {
      await api.logout();
      setUser(null);
      setDemoState(false);
    },
    toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
  };
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toast-wrap" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function relTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  const abs = Math.abs(diff);
  const future = diff < 0;
  const mins = Math.round(abs / 60000);
  let s: string;
  if (mins < 1) s = 'just now';
  else if (mins < 60) s = `${mins}m`;
  else if (mins < 1440) s = `${Math.round(mins / 60)}h`;
  else s = `${Math.round(mins / 1440)}d`;
  if (s === 'just now') return s;
  return future ? `in ${s}` : `${s} ago`;
}
export const absTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
export function Time({ iso }: { iso: string | null | undefined }) {
  return (
    <time dateTime={iso ?? undefined} title={absTime(iso)}>
      {relTime(iso)}
    </time>
  );
}
