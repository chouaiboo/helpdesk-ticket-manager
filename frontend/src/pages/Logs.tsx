import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { Empty, PageHead, Skeletons } from '../components/ui';
import { relTime } from '../hooks/app';

interface LogEntry {
  id: string;
  action: string;
  description: string;
  entity: string | null;
  entity_id: number | null;
  user: { id: number; name: string; email: string; role: string } | null;
  ip_address: string | null;
  created_at: string;
}

const ACTION_LABELS: Record<string, string> = {
  'auth.login': 'Sign in',
  'auth.logout': 'Sign out',
  'auth.password_reset_requested': 'Reset requested',
  'auth.password_reset': 'Password reset',
  'ticket.created': 'Ticket created',
  'ticket.state': 'State change',
  'ticket.assigned_to_id': 'Assignment',
  'ticket.assignment_group_id': 'Group change',
  'ticket.priority': 'Priority change',
};

export default function Logs() {
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['logs', search, action, page],
    queryFn: () => api.logs({ search, action, page }) as Promise<{ data: LogEntry[]; meta: { total: number; last_page: number } }>,
  });
  const rows = q.data?.data ?? [];
  return (
    <>
      <PageHead title="Activity log" subtitle="Every sign-in, ticket change and system event, newest first." />
      <section className="card" style={{ marginBottom: 16 }}>
        <div className="filter-bar">
          <div className="field grow">
            <label htmlFor="log-search">Search</label>
            <input id="log-search" className="input" placeholder="Ticket number, user, action…"
              value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <div className="field">
            <label htmlFor="log-action">Type</label>
            <select id="log-action" className="input" value={action}
              onChange={(e) => { setAction(e.target.value); setPage(1); }}>
              <option value="">All events</option>
              <option value="auth.">Authentication</option>
              <option value="ticket.">Tickets</option>
              <option value="auth.login">Sign-ins</option>
              <option value="ticket.created">Ticket created</option>
              <option value="ticket.state">State changes</option>
            </select>
          </div>
        </div>
      </section>
      <section className="card" aria-label="Activity log">
        {q.isLoading && <Skeletons n={6} />}
        {!q.isLoading && rows.length === 0 && <Empty title="No log entries" hint="Events will appear here as people use the system." />}
        {rows.length > 0 && (
          <div className="table-wrap" style={{ display: 'block', overflowX: 'auto' }}>
            <table aria-label="Activity log">
              <thead><tr><th>When</th><th>Event</th><th>Description</th><th>User</th><th>IP</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="small" title={r.created_at}>{relTime(r.created_at)}<div className="muted">{new Date(r.created_at).toLocaleString()}</div></td>
                    <td><span className="badge state">{ACTION_LABELS[r.action] ?? r.action}</span></td>
                    <td>{r.description}</td>
                    <td>{r.user ? <>{r.user.name}<div className="muted small">{r.user.role?.replace('_', ' ')}</div></> : <span className="muted">System</span>}</td>
                    <td className="small muted">{r.ip_address ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {(q.data?.meta.last_page ?? 1) > 1 && (
          <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
            <span className="muted small">{q.data?.meta.total} entries</span>
            <span className="row">
              <button className="btn secondary small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="small">Page {page} / {q.data?.meta.last_page}</span>
              <button className="btn secondary small" disabled={page >= (q.data?.meta.last_page ?? 1)} onClick={() => setPage(page + 1)}>Next</button>
            </span>
          </div>
        )}
      </section>
    </>
  );
}
