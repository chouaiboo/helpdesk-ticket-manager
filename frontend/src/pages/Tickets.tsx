import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { api, downloadBlob } from '../api/client';
import { Empty, PageHead, PriorityBadge, Skeletons, SlaBadge, StateBadge } from '../components/ui';
import Icon, { type IconName } from '../components/icons';
import { Time, useApp } from '../hooks/app';
import { STATE_LABELS, TYPE_LABELS, type SavedFilter, type TicketList } from '../types';

export default function Tickets() {
  const [params, setParams] = useSearchParams();
  const { toast, user } = useApp();
  const qc = useQueryClient();
  const searchRef = useRef<HTMLInputElement>(null);
  const get = (k: string) => params.get(k) ?? '';
  const filters = {
    search: get('search'),
    type: get('type'),
    state: get('state'),
    priority: get('priority'),
    group_id: get('group_id'),
    scope: get('scope'),
    page: Number(get('page') || 1),
    per_page: 15,
  };
  useEffect(() => {
    if (params.get('focus') === 'search') searchRef.current?.focus();
  }, [params]);
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    p.delete('focus');
    if (v) p.set(k, v);
    else p.delete(k);
    if (k !== 'page') p.delete('page');
    setParams(p);
  };
  const q = useQuery({
    queryKey: ['tickets', filters],
    queryFn: () => api.listTickets(filters) as Promise<TicketList>,
  });
  const saved = useQuery({
    queryKey: ['saved-filters'],
    queryFn: () => api.savedFilters() as Promise<SavedFilter[]>,
  });
  const [filterName, setFilterName] = useState('');
  const saveFilter = useMutation({
    mutationFn: () =>
      api.createSavedFilter(
        filterName,
        Object.fromEntries(
          Object.entries(filters)
            .filter(([k, v]) => v && k !== 'page' && k !== 'per_page')
            .map(([k, v]) => [k, String(v)]),
        ),
      ),
    onSuccess: () => {
      toast('Filter saved');
      setFilterName('');
      qc.invalidateQueries({ queryKey: ['saved-filters'] });
    },
    onError: (e) => toast(String(e), 'error'),
  });
  const delFilter = useMutation({
    mutationFn: (id: number) => api.deleteSavedFilter(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['saved-filters'] }),
  });
  const exportCsv = async () => {
    try {
      downloadBlob(await api.exportCsv(filters), 'tickets.csv');
      toast('CSV exported');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Export failed', 'error');
    }
  };
  const rows = q.data?.data ?? [];
  const meta = q.data?.meta;

  return (
    <>
      <PageHead
        title={user?.role === 'end_user' ? 'My tickets' : 'Tickets'}
        subtitle={meta ? `${meta.total} record${meta.total === 1 ? '' : 's'}` : 'Loading…'}
        actions={
          <>
            <button className="btn secondary" onClick={exportCsv}>
              <Icon name="download" size={16} /> Export CSV
            </button>
            <Link className="btn" to="/tickets/new">
              <Icon name="plus" size={16} /> New ticket
            </Link>
          </>
        }
      />
      <div className="quick-filters" role="group" aria-label="Quick filters">
        {([
          ['', 'All tickets', 'ticket'],
          ['assigned_me', 'Assigned to me', 'user'],
          ['my_group', 'My group', 'users'],
          ['unassigned', 'Unassigned', 'inbox'],
          ['open', 'Open', 'clock'],
          ['high', 'P1 / P2', 'flame'],
          ['breached', 'SLA breached', 'alert'],
          ['near_breach', 'Near breach', 'clock'],
          ['opened_by_me', 'Opened by me', 'check'],
        ] as [string, string, IconName][]).map(([v, label, icon]) => (
          <button key={v || 'all'} type="button"
            className={`qf-chip${filters.scope === v ? ' active' : ''}`}
            aria-pressed={filters.scope === v}
            onClick={() => set('scope', v)}>
            <Icon name={icon} size={15} /> {label}
          </button>
        ))}
        {(filters.search || filters.type || filters.state || filters.priority || filters.scope) && (
          <button type="button" className="qf-chip clear" onClick={() => setParams(new URLSearchParams())}>
            <Icon name="x" size={15} /> Clear all
          </button>
        )}
      </div>
      <section className="card" aria-label="Filters" style={{ marginBottom: 16 }}>
        <div className="filter-bar">
          <div className="field grow">
            <label htmlFor="f-search">Search</label>
            <input
              id="f-search"
              ref={searchRef}
              data-search-input
              className="input"
              type="search"
              placeholder="Number, summary, caller…  ( / )"
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="f-type">Type</label>
            <select
              id="f-type"
              className="input"
              value={filters.type}
              onChange={(e) => set('type', e.target.value)}
            >
              <option value="">All types</option>
              {Object.entries(TYPE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-state">State</label>
            <select
              id="f-state"
              className="input"
              value={filters.state}
              onChange={(e) => set('state', e.target.value)}
            >
              <option value="">All states</option>
              {Object.entries(STATE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-pri">Priority</label>
            <select
              id="f-pri"
              className="input"
              value={filters.priority}
              onChange={(e) => set('priority', e.target.value)}
            >
              <option value="">All</option>
              {[1, 2, 3, 4, 5].map((p) => (
                <option key={p} value={p}>
                  P{p}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-scope">Scope</label>
            <select
              id="f-scope"
              className="input"
              value={filters.scope}
              onChange={(e) => set('scope', e.target.value)}
            >
              <option value="">All records</option>
              <option value="assigned_me">Assigned to me</option>
              <option value="my_group">My group</option>
              <option value="unassigned">Unassigned</option>
              <option value="open">Open</option>
              <option value="high">P1 / P2</option>
              <option value="breached">SLA breached</option>
              <option value="near_breach">Near breach</option>
              <option value="opened_by_me">Opened by me</option>
            </select>
          </div>
        </div>
        <div className="row" style={{ marginTop: 14 }} aria-label="Saved filters">
          <strong className="small">Saved:</strong>
          {(saved.data ?? []).map((f) => (
            <span key={f.id} className="row" style={{ gap: 2 }}>
              <button className="btn ghost small" onClick={() => setParams(new URLSearchParams(f.filters))}>
                {f.name}
              </button>
              <button
                className="btn ghost small"
                aria-label={`Delete saved filter ${f.name}`}
                onClick={() => delFilter.mutate(f.id)}
              >
                ✕
              </button>
            </span>
          ))}
          <input
            className="input"
            style={{ maxWidth: 190, minHeight: 34 }}
            placeholder="Name this filter"
            aria-label="Saved filter name"
            value={filterName}
            onChange={(e) => setFilterName(e.target.value)}
          />
          <button
            className="btn secondary small"
            disabled={!filterName.trim() || saveFilter.isPending}
            onClick={() => saveFilter.mutate()}
          >
            Save filter
          </button>
        </div>
      </section>

      {q.isLoading && <Skeletons n={6} />}
      {q.isError && (
        <div className="card">
          <Empty title="Could not load tickets" hint="Try again, or check the API connection." />
        </div>
      )}
      {q.data && rows.length === 0 && (
        <div className="card">
          <Empty title="No tickets match" hint="Adjust the filters, or create a new ticket." />
        </div>
      )}
      {rows.length > 0 && (
        <>
          <div className="card table-wrap" style={{ padding: 6 }}>
            <table aria-label="Tickets">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Summary</th>
                  <th>Priority</th>
                  <th>State</th>
                  <th>SLA</th>
                  <th>Caller</th>
                  <th>Assigned</th>
                  <th>Group</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <Link to={`/tickets/${t.id}`}>
                        <strong>{t.number}</strong>
                      </Link>
                      <div className="muted small">{TYPE_LABELS[t.type]}</div>
                    </td>
                    <td>
                      <Link to={`/tickets/${t.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {t.short_description}
                      </Link>
                      <div className="muted small">
                        {t.category} · {t.subcategory}
                      </div>
                    </td>
                    <td>
                      <PriorityBadge p={t.priority} />
                    </td>
                    <td>
                      <StateBadge s={t.state} />
                    </td>
                    <td>
                      <SlaBadge ticket={t} />
                    </td>
                    <td>{t.caller.name}</td>
                    <td>{t.assigned_to?.name ?? <span className="muted">Unassigned</span>}</td>
                    <td>{t.assignment_group?.name ?? '—'}</td>
                    <td>
                      <Time iso={t.created_at} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="ticket-cards">
            {rows.map((t) => (
              <Link
                key={t.id}
                to={`/tickets/${t.id}`}
                className="card"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className="spread">
                  <strong>{t.number}</strong>
                  <PriorityBadge p={t.priority} />
                </div>
                <p style={{ margin: '6px 0' }}>{t.short_description}</p>
                <div className="row">
                  <StateBadge s={t.state} />
                  <SlaBadge ticket={t} />
                  <span className="muted small">
                    {t.assigned_to?.name ?? 'Unassigned'} · <Time iso={t.created_at} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
          {meta && meta.last_page > 1 && (
            <nav className="row" style={{ marginTop: 16, justifyContent: 'center' }} aria-label="Pagination">
              <button
                className="btn secondary small"
                disabled={meta.current_page <= 1}
                onClick={() => set('page', String(meta.current_page - 1))}
              >
                ← Previous
              </button>
              <span className="muted">
                Page {meta.current_page} of {meta.last_page}
              </span>
              <button
                className="btn secondary small"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => set('page', String(meta.current_page + 1))}
              >
                Next →
              </button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
