import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, downloadBlob } from '../api/client';
import { BarChart, TrendChart } from '../components/charts';
import { PageHead, Skeletons } from '../components/ui';
import { useApp } from '../hooks/app';
import { STATE_LABELS, TYPE_LABELS, type DashboardSummary } from '../types';

export default function Reports() {
  const { toast } = useApp();
  const [filters, setFilters] = useState({ type: '', state: '', priority: '', scope: '' });
  const [busy, setBusy] = useState(false);
  const dash = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.dashboard() as Promise<DashboardSummary>,
  });
  const set = (k: string, v: string) => setFilters((f) => ({ ...f, [k]: v }));
  const exportCsv = async () => {
    setBusy(true);
    try {
      downloadBlob(await api.exportCsv(filters), 'tickets-report.csv');
      toast('Report CSV downloaded');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Export failed', 'error');
    } finally {
      setBusy(false);
    }
  };
  const d = dash.data;
  return (
    <>
      <PageHead
        title="Reports"
        subtitle="Filter, review the summary, and export CSV. A scheduled report email can be configured in Admin."
      />
      <section className="card" style={{ marginBottom: 16 }} aria-label="Report filters">
        <div className="filter-bar">
          <div className="field">
            <label htmlFor="r-type">Type</label>
            <select
              id="r-type"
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
            <label htmlFor="r-state">State</label>
            <select
              id="r-state"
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
            <label htmlFor="r-pri">Priority</label>
            <select
              id="r-pri"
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
            <label htmlFor="r-scope">Scope</label>
            <select
              id="r-scope"
              className="input"
              value={filters.scope}
              onChange={(e) => set('scope', e.target.value)}
            >
              <option value="">All records</option>
              <option value="open">Open</option>
              <option value="breached">SLA breached</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </div>
          <button className="btn" onClick={exportCsv} disabled={busy}>
            {busy ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </section>
      {dash.isLoading && <Skeletons n={4} />}
      {d && (
        <div className="grid">
          <section className="grid kpis" aria-label="Report summary">
            {[
              ['Open', d.totals.open],
              ['Breached', d.totals.breached],
              ['Near breach', d.totals.near_breach],
              ['Unassigned', d.totals.unassigned],
              ['SLA compliance', `${d.sla_compliance_percent}%`],
              ['Avg resolution', `${d.avg_resolution_hours}h`],
            ].map(([label, num]) => (
              <div key={String(label)} className="card">
                <span className="lbl muted" style={{ fontWeight: 600 }}>
                  {label}
                </span>
                <div style={{ fontSize: 30, fontWeight: 800 }}>{num}</div>
              </div>
            ))}
          </section>
          <div className="grid two">
            <section className="card">
              <h2 style={{ marginTop: 0 }}>Open by group</h2>
              <BarChart data={d.open_by_group.map((g) => ({ label: g.name, key: g.name, value: g.count }))} />
            </section>
            <section className="card">
              <h2 style={{ marginTop: 0 }}>Trend (14 days)</h2>
              <TrendChart data={d.trend} />
            </section>
          </div>
        </div>
      )}
    </>
  );
}
