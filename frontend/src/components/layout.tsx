import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import Icon, { type IconName } from './icons';
import { useApp } from '../hooks/app';
import { Avatar, Modal } from './ui';
import NotificationBell from './NotificationBell';

interface NavItem {
  to: string;
  label: string;
  icon: IconName;
}
export function navFor(role: string | undefined): NavItem[] {
  if (role === 'end_user')
    return [
      { to: '/tickets?scope=mine', label: 'My tickets', icon: 'ticket' },
      { to: '/tickets/new', label: 'New request', icon: 'plus' },
      { to: '/kb', label: 'Knowledge base', icon: 'kb' },
    ];
  const items: NavItem[] = [
    { to: '/', label: 'Dashboard', icon: 'dashboard' },
    { to: '/tickets', label: 'Tickets', icon: 'ticket' },
    { to: '/queues', label: 'Queues', icon: 'queues' },
    { to: '/kb', label: 'Knowledge base', icon: 'kb' },
    { to: '/reports', label: 'Reports', icon: 'reports' },
  ];
  if (role === 'admin') items.push({ to: '/logs', label: 'Activity log', icon: 'logs' }, { to: '/admin', label: 'Admin', icon: 'admin' });
  return items;
}

export function Layout({ children }: { children: ReactNode }) {
  const { user, demo, theme, toggleTheme, logout } = useApp();
  const navigate = useNavigate();
  const [shortcuts, setShortcuts] = useState(false);
  const pendingG = useRef(false);
  const items = navFor(user?.role);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable;
      if (e.key === 'Escape') {
        setShortcuts(false);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '?') {
        setShortcuts(true);
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        const s = document.querySelector<HTMLInputElement>('[data-search-input]');
        if (s) s.focus();
        else navigate('/tickets?focus=search');
        return;
      }
      if (e.key === 'n') {
        navigate('/tickets/new');
        return;
      }
      if (pendingG.current) {
        pendingG.current = false;
        const map: Record<string, string> = {
          d: '/',
          t: '/tickets',
          q: '/queues',
          k: '/kb',
          r: '/reports',
          a: '/admin',
        };
        if (map[e.key]) navigate(map[e.key]);
        return;
      }
      if (e.key === 'g') {
        pendingG.current = true;
        setTimeout(() => {
          pendingG.current = false;
        }, 900);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [navigate]);

  return (
    <div className="shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <Link
          to="/"
          className="brand"
          style={{ textDecoration: 'none', color: 'inherit' }}
          aria-label="NorthDesk ITSM home"
        >
          <span className="brand-mark" aria-hidden="true">
            N
          </span>
          <span>
            <b>NorthDesk</b>
            <span>IT service management</span>
          </span>
        </Link>
        <nav className="nav" aria-label="Primary">
          {items.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.to === '/'}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <span className="nav-icon" aria-hidden="true"><Icon name={i.icon} size={17} /></span>
              {i.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          {demo && (
            <span className="badge demo" title="Seeded in-browser data; no backend connected">
              ● Demo data
            </span>
          )}
          <button
            className="btn secondary small"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? '☀ Light theme' : '☾ Dark theme'}
          </button>
          <button className="btn ghost small" onClick={() => setShortcuts(true)}>
            Keyboard shortcuts <span className="kbd">?</span>
          </button>
          {user && (
            <div className="user-chip">
              <Avatar name={user.name} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <strong
                  className="small"
                  style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}
                >
                  {user.name}
                </strong>
                <span className="muted small">{user.role?.replace('_', ' ')}</span>
              </div>
              <button
                className="btn ghost small"
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
              >
                Log out
              </button>
            </div>
          )}
        </div>
      </aside>
      <main className="main" id="main">
        <div className="account-bar" aria-label="Account">
          <span className="muted small">
            {user ? (
              <>
                Logged in as <strong style={{ color: 'var(--text)' }}>{user.name}</strong> (
                {user.role?.replace('_', ' ')})
              </>
            ) : (
              'Not logged in'
            )}
          </span>
          {user ? (
            <span className="row">
              <NotificationBell />
              <button
              className="btn secondary small"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
            >
                Logout
              </button>
            </span>
          ) : (
            <Link className="btn small" to="/login">
              Login
            </Link>
          )}
        </div>
        {children}
      </main>
      <nav className="mobile-nav" aria-label="Primary mobile">
        {items.slice(0, 5).map((i) => (
          <NavLink
            key={i.to}
            to={i.to}
            end={i.to === '/'}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <span aria-hidden="true" style={{ fontSize: 17 }}>
              <Icon name={i.icon} size={20} />
            </span>
            {i.label.replace('Knowledge base', 'KB')}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--muted)',
            fontSize: 11.5,
            fontWeight: 650,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            padding: '5px 7px',
            cursor: 'pointer',
          }}
        >
          <span aria-hidden="true" style={{ fontSize: 17 }}>
            {theme === 'dark' ? '☀' : '☾'}
          </span>
          Theme
        </button>
        <button
          type="button"
          aria-label="Logout"
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--danger)',
            fontSize: 11.5,
            fontWeight: 650,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            padding: '5px 7px',
            cursor: 'pointer',
          }}
        >
          <span aria-hidden="true" style={{ fontSize: 17 }}>
            ⏻
          </span>
          Logout
        </button>
      </nav>
      <Modal open={shortcuts} title="Keyboard shortcuts" onClose={() => setShortcuts(false)}>
        <table>
          <tbody>
            {[
              ['g then d', 'Dashboard'],
              ['g then t', 'Tickets'],
              ['g then q', 'Queues'],
              ['g then k', 'Knowledge base'],
              ['n', 'New ticket'],
              ['/', 'Focus search'],
              ['?', 'This dialog'],
              ['Esc', 'Close dialog'],
            ].map(([k, v]) => (
              <tr key={k}>
                <td>
                  <span className="kbd">{k}</span>
                </td>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Modal>
    </div>
  );
}
