import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { BarChart, DonutChart, TrendChart } from '../components/charts';
import { Empty, PageHead, PriorityBadge, Skeletons, StateBadge } from '../components/ui';
import type { Ticket } from '../types';
import { STATE_LABELS, type DashboardSummary, type TicketState } from '../types';

export default function Dashboard() {
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.dashboard() as Promise<DashboardSummary>,
  });
  const recent = useQuery({
    queryKey: ['recent-tickets'],
    queryFn: () => api.recentTickets() as Promise<Ticket[]>,
  });
  const d = q.data;
  const toTickets = (params: string) => navigate(`/tickets?${params}`);

  return (
    <>
      <PageHead
        title="Dashboard"
        subtitle="Service health at a glance — select any figure to drill down."
        actions={
          <Link className="btn" to="/tickets/new">
            + New ticket
          </Link>
        }
      />
      {q.isLoading && <Skeletons n={6} />}
      {q.isError && (
        <div className="card">
          <Empty
            title="Could not load the dashboard"
            hint="Check the API connection, or explore the demo from the login screen."
          />
        </div>
      )}
      {(recent.data?.length ?? 0) > 0 && (
        <section className="card" aria-label="Recently viewed" style={{ marginBottom: 16 }}>
          <h2 style={{ marginTop: 0 }}>Historique — recently viewed</h2>
          <div className="row">
            {recent.data!.map((t) => (
              <Link key={t.id} to={`/tickets/${t.id}`} className="btn secondary small"
                title={t.short_description}>
                {t.number} <PriorityBadge p={t.priority} /> <StateBadge s={t.state} />
              </Link>
            ))}
          </div>
        </section>
      )}
      {d && (
        <div className="grid">
          <section className="grid kpis" aria-label="Key figures">
            {[
              { label: 'Open tickets', num: d.totals.open, go: 'scope=open' },
              {
                label: 'SLA breached',
                num: d.totals.breached,
                go: 'scope=breached',
                alert: d.totals.breached > 0,
              },
              { label: 'Near breach', num: d.totals.near_breach, go: 'scope=near_breach' },
              { label: 'Unassigned', num: d.totals.unassigned, go: 'scope=unassigned' },
              { label: 'SLA compliance', num: `${d.sla_compliance_percent}%`, go: 'scope=open' },
              { label: 'Avg resolution', num: `${d.avg_resolution_hours}h`, go: 'state=resolved' },
            ].map((k) => (
              <button
                key={k.label}
                type="button"
                className={`card kpi ${k.alert ? 'alert' : ''}`}
                onClick={() => toTickets(k.go)}
                aria-label={`${k.label}: ${k.num}. View tickets.`}
              >
                <span className="lbl">{k.label}</span>
                <div className="num">{k.num}</div>
              </button>
            ))}
          </section>
          <div className="grid two">
            <section className="card" aria-label="Open by priority">
              <h2 style={{ marginTop: 0 }}>Open by priority</h2>
              <BarChart
                data={[1, 2, 3, 4, 5].map((p) => ({
                  label: `P${p}`,
                  key: String(p),
                  value: d.open_by_priority[String(p)] ?? 0,
                }))}
                colors={['#b42318', '#dc6803', '#b54708', '#175cd3', '#5b6b7a']}
                onSelect={(p) => toTickets(`priority=${p}&scope=open`)}
              />
            </section>
            <section className="card" aria-label="Open by state">
              <h2 style={{ marginTop: 0 }}>Open by state</h2>
              <DonutChart
                data={Object.entries(d.open_by_state).map(([s, v]) => ({
                  label: STATE_LABELS[s as TicketState] ?? s,
                  key: s,
                  value: v,
                }))}
                onSelect={(s) => toTickets(`state=${s}`)}
              />
            </section>
            <section className="card" aria-label="Open by group">
              <h2 style={{ marginTop: 0 }}>Open by group</h2>
              <BarChart
                data={d.open_by_group.map((g) => ({ label: g.name, key: g.name, value: g.count }))}
                onSelect={() => navigate('/queues')}
              />
            </section>
            <section className="card" aria-label="Created versus resolved trend">
              <h2 style={{ marginTop: 0 }}>Created vs resolved (14 days)</h2>
              <TrendChart data={d.trend} />
            </section>
          </div>
        </div>
      )}
    </>
  );
}
