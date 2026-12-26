import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import {
  Avatar,
  ConfirmDialog,
  Empty,
  PageHead,
  PriorityBadge,
  Skeletons,
  SlaBadge,
  StateBadge,
} from '../components/ui';
import { Time, absTime, useApp } from '../hooks/app';
import {
  STATE_LABELS,
  TRANSITIONS,
  TYPE_LABELS,
  type Activity,
  type Attachment,
  type AuditEntry,
  type Group,
  type KbArticle,
  type Ticket,
  type TicketState,
  type User,
} from '../types';

export default function TicketDetail() {
  const { id } = useParams();
  const ticketId = Number(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { toast, user } = useApp();
  const [tab, setTab] = useState<'all' | 'internal' | 'customer'>('all');
  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<'internal' | 'customer'>('internal');
  const [note, setNote] = useState('');
  const [assignee, setAssignee] = useState('');
  const [groupId, setGroupId] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const q = useQuery({
    queryKey: ['ticket', ticketId],
    queryFn: () => api.getTicket(ticketId) as Promise<Ticket>,
  });
  const activity = useQuery({
    queryKey: ['activity', ticketId],
    queryFn: () => api.listActivity(ticketId) as Promise<Activity[]>,
  });
  const attachments = useQuery({
    queryKey: ['attachments', ticketId],
    queryFn: () => api.listAttachments(ticketId) as Promise<Attachment[]>,
  });
  const audit = useQuery({
    queryKey: ['audit', ticketId],
    queryFn: () => api.audit(ticketId) as Promise<AuditEntry[]>,
  });
  const linked = useQuery({
    queryKey: ['linked-kb', ticketId],
    queryFn: () => api.linkedKb(ticketId) as Promise<KbArticle[]>,
  });
  const users = useQuery({ queryKey: ['users'], queryFn: () => api.users() as Promise<User[]> });
  const groups = useQuery({ queryKey: ['groups'], queryFn: () => api.groups() as Promise<Group[]> });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['ticket', ticketId] });
    qc.invalidateQueries({ queryKey: ['activity', ticketId] });
    qc.invalidateQueries({ queryKey: ['audit', ticketId] });
    qc.invalidateQueries({ queryKey: ['tickets'] });
    qc.invalidateQueries({ queryKey: ['dashboard'] });
  };
  const onErr = (e: unknown) => toast(e instanceof Error ? e.message : 'Action failed', 'error');
  const transition = useMutation({
    mutationFn: (s: TicketState) => api.transition(ticketId, s, note || undefined),
    onSuccess: (_d, s) => {
      toast(`Moved to ${STATE_LABELS[s]}`);
      setNote('');
      invalidate();
    },
    onError: onErr,
  });
  const assign = useMutation({
    mutationFn: (p: { assigned_to?: number; group_id?: number; strategy?: string }) =>
      api.assign(ticketId, p),
    onSuccess: () => {
      toast('Assignment updated');
      invalidate();
    },
    onError: onErr,
  });
  const post = useMutation({
    mutationFn: () => api.addActivity(ticketId, body, visibility),
    onSuccess: () => {
      toast(visibility === 'internal' ? 'Work note added' : 'Comment posted');
      setBody('');
      invalidate();
    },
    onError: onErr,
  });
  const upload = useMutation({
    mutationFn: (f: File) => api.uploadAttachment(ticketId, f),
    onSuccess: () => {
      toast('Attachment uploaded');
      qc.invalidateQueries({ queryKey: ['attachments', ticketId] });
    },
    onError: onErr,
  });
  const del = useMutation({
    mutationFn: () => api.deleteTicket(ticketId),
    onSuccess: () => {
      toast('Ticket deleted');
      navigate('/tickets');
    },
    onError: onErr,
  });

  if (q.isLoading) return <Skeletons n={6} />;
  if (q.isError || !q.data)
    return (
      <div className="card">
        <Empty title="Ticket not found" hint="It may have been deleted." />
        <p style={{ textAlign: 'center' }}>
          <Link className="btn secondary" to="/tickets">
            Back to tickets
          </Link>
        </p>
      </div>
    );
  const t = q.data;
  const acts = (activity.data ?? []).filter((a) => tab === 'all' || a.visibility === tab);
  const canWork = user?.role !== 'end_user';

  return (
    <>
      <PageHead
        title={`${t.number} — ${t.short_description}`}
        subtitle={`${TYPE_LABELS[t.type]} · opened by ${t.caller.name}`}
        actions={
          <>
            <PriorityBadge p={t.priority} />
            <StateBadge s={t.state} />
            <SlaBadge ticket={t} />
            {canWork && (
              <button className="btn danger small" onClick={() => setConfirmDelete(true)}>
                Delete
              </button>
            )}
          </>
        }
      />
      <div className="detail-grid">
        <div className="grid">
          <section className="card" aria-label="Ticket details">
            <dl className="fields">
              <div>
                <dt>Category</dt>
                <dd>
                  {t.category} · {t.subcategory}
                </dd>
              </div>
              <div>
                <dt>Impact / Urgency</dt>
                <dd>
                  {t.impact} / {t.urgency}
                </dd>
              </div>
              <div>
                <dt>Channel</dt>
                <dd>{t.channel}</dd>
              </div>
              <div>
                <dt>Caller</dt>
                <dd>{t.caller.name}</dd>
              </div>
              <div>
                <dt>Assigned to</dt>
                <dd>{t.assigned_to?.name ?? 'Unassigned'}</dd>
              </div>
              <div>
                <dt>Group</dt>
                <dd>{t.assignment_group?.name ?? '—'}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>
                  <Time iso={t.created_at} />
                </dd>
              </div>
              <div>
                <dt>Updated</dt>
                <dd>
                  <Time iso={t.updated_at} />
                </dd>
              </div>
              {t.resolved_at && (
                <div>
                  <dt>Resolved</dt>
                  <dd>
                    <Time iso={t.resolved_at} />
                  </dd>
                </div>
              )}
            </dl>
            <h2>Description</h2>
            <p style={{ whiteSpace: 'pre-wrap' }}>{t.description}</p>
          </section>

          <section className="card" aria-label="Activity stream">
            <div className="spread">
              <h2 style={{ margin: 0 }}>Activity</h2>
              <div className="tabs" role="tablist" aria-label="Activity filter">
                {(
                  [
                    ['all', 'All'],
                    ['internal', 'Work notes'],
                    ['customer', 'Customer comments'],
                  ] as const
                ).map(([v, l]) => (
                  <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v)}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ marginTop: 12 }}>
              {activity.isLoading && <Skeletons n={3} />}
              {acts.length === 0 && !activity.isLoading && <Empty title="No activity yet" />}
              {acts.map((a) => (
                <article key={a.id} className={`activity-item ${a.visibility}`}>
                  <div className="row">
                    <Avatar name={a.author.name} />
                    <strong>{a.author.name}</strong>
                    <span className={`badge ${a.visibility === 'internal' ? 'near' : 'ok'}`}>
                      {a.visibility === 'internal' ? 'Work note' : 'Customer comment'}
                    </span>
                    <span className="muted small">
                      <Time iso={a.created_at} />
                    </span>
                  </div>
                  <p style={{ margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{a.body}</p>
                </article>
              ))}
            </div>
            <form
              className="grid"
              style={{ marginTop: 16 }}
              onSubmit={(e) => {
                e.preventDefault();
                if (body.trim()) post.mutate();
              }}
            >
              <div className="field">
                <label htmlFor="composer">
                  {visibility === 'internal' ? 'Add a work note (internal)' : 'Reply to customer'}
                </label>
                <textarea
                  id="composer"
                  className="input"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write an update…"
                  required
                />
              </div>
              <div className="spread">
                <div className="tabs" role="group" aria-label="Visibility">
                  <button
                    type="button"
                    aria-pressed={visibility === 'internal'}
                    aria-selected={visibility === 'internal'}
                    onClick={() => setVisibility('internal')}
                    disabled={!canWork}
                  >
                    Work note
                  </button>
                  <button
                    type="button"
                    aria-pressed={visibility === 'customer'}
                    aria-selected={visibility === 'customer'}
                    onClick={() => setVisibility('customer')}
                  >
                    Customer comment
                  </button>
                </div>
                <button className="btn" type="submit" disabled={post.isPending || !body.trim()}>
                  Post
                </button>
              </div>
            </form>
          </section>

          <section className="card" aria-label="Audit trail">
            <h2 style={{ marginTop: 0 }}>Audit trail</h2>
            {(audit.data ?? []).length === 0 && <p className="muted">No recorded changes.</p>}
            <table>
              <thead>
                <tr>
                  <th>Field</th>
                  <th>From</th>
                  <th>To</th>
                  <th>By</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {(audit.data ?? []).map((a) => (
                  <tr key={a.id}>
                    <td>{a.field}</td>
                    <td>{a.old_value ?? '—'}</td>
                    <td>{a.new_value ?? '—'}</td>
                    <td>{a.actor.name}</td>
                    <td>
                      <Time iso={a.created_at} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <div className="grid">
          <section className="card" aria-label="State transitions">
            <h2 style={{ marginTop: 0 }}>Move ticket</h2>
            <div className="field" style={{ marginBottom: 10 }}>
              <label htmlFor="trans-note">Resolution / transition note (optional)</label>
              <input
                id="trans-note"
                className="input"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div className="chip-row">
              {TRANSITIONS[t.state].map((s) => (
                <button
                  key={s}
                  className={`btn small ${s === 'cancelled' ? 'danger' : ''}`}
                  disabled={transition.isPending}
                  onClick={() => transition.mutate(s)}
                >
                  → {STATE_LABELS[s]}
                </button>
              ))}
              {TRANSITIONS[t.state].length === 0 && (
                <span className="muted">Terminal state — no further transitions.</span>
              )}
            </div>
          </section>

          <section className="card" aria-label="Assignment">
            <h2 style={{ marginTop: 0 }}>Assignment</h2>
            <div className="grid">
              <div className="field">
                <label htmlFor="assignee">Assign to</label>
                <select
                  id="assignee"
                  className="input"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                >
                  <option value="">Select agent…</option>
                  {(users.data ?? [])
                    .filter((u) => u.role !== 'end_user')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role.replace('_', ' ')})
                      </option>
                    ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="group">Assignment group</label>
                <select
                  id="group"
                  className="input"
                  value={groupId}
                  onChange={(e) => setGroupId(e.target.value)}
                >
                  <option value="">Keep current group</option>
                  {(groups.data ?? []).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="row">
                <button
                  className="btn small"
                  disabled={assign.isPending || (!assignee && !groupId)}
                  onClick={() =>
                    assign.mutate({
                      assigned_to: assignee ? Number(assignee) : undefined,
                      group_id: groupId ? Number(groupId) : undefined,
                    })
                  }
                >
                  Assign
                </button>
                <button
                  className="btn secondary small"
                  disabled={assign.isPending}
                  onClick={() =>
                    assign.mutate({
                      strategy: 'round_robin',
                      group_id: groupId ? Number(groupId) : undefined,
                    })
                  }
                >
                  Round-robin
                </button>
                {user && (
                  <button
                    className="btn ghost small"
                    disabled={assign.isPending}
                    onClick={() => assign.mutate({ assigned_to: user.id })}
                  >
                    Assign to me
                  </button>
                )}
              </div>
            </div>
          </section>

          <section className="card" aria-label="SLA">
            <h2 style={{ marginTop: 0 }}>SLA</h2>
            <dl className="fields" style={{ gridTemplateColumns: '1fr' }}>
              <div>
                <dt>Response due</dt>
                <dd title={absTime(t.sla.response_due_at)}>
                  <Time iso={t.sla.response_due_at} />
                  <span className={`badge ${t.sla.response_state ?? (t.sla.response_breached ? 'breached' : 'ok')}`} style={{ marginLeft: 8 }}>
                    {t.sla.response_state === 'met' ? 'met' : (t.sla.response_state ?? (t.sla.response_breached ? 'breached' : 'on track')).replace('_', ' ')}
                  </span>
                  {t.sla.first_response_at && (
                    <span className="muted small" style={{ marginLeft: 8 }}>
                      responded <Time iso={t.sla.first_response_at} />
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Resolution due</dt>
                <dd title={absTime(t.sla.resolution_due_at)}>
                  <Time iso={t.sla.resolution_due_at} />
                  <span className={`badge ${t.sla.resolution_state ?? (t.sla.resolution_breached ? 'breached' : 'ok')}`} style={{ marginLeft: 8 }}>
                    {(t.sla.resolution_state ?? (t.sla.resolution_breached ? 'breached' : 'on track')).replace('_', ' ')}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <SlaBadge ticket={t} />
                </dd>
              </div>
            </dl>
          </section>

          <section className="card" aria-label="Attachments">
            <h2 style={{ marginTop: 0 }}>Attachments</h2>
            {(attachments.data ?? []).map((a) => (
              <p key={a.id} className="row" style={{ justifyContent: 'space-between' }}>
                <span>📎 {a.url ? <a href={a.url}>{a.name}</a> : a.name}</span>
                <span className="muted small">{Math.max(1, Math.round(a.size / 1024))} KB</span>
              </p>
            ))}
            {(attachments.data ?? []).length === 0 && <p className="muted small">No attachments.</p>}
            <div className="field">
              <label htmlFor="upload">Upload attachment</label>
              <input
                id="upload"
                className="input"
                type="file"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) upload.mutate(f);
                  e.target.value = '';
                }}
              />
            </div>
          </section>

          <section className="card" aria-label="Linked knowledge">
            <h2 style={{ marginTop: 0 }}>Linked knowledge</h2>
            {(linked.data ?? []).map((a) => (
              <p key={a.id}>
                <Link to={`/kb/${a.id}`}>
                  {a.number} — {a.title}
                </Link>
              </p>
            ))}
            {(linked.data ?? []).length === 0 && (
              <p className="muted small">
                No articles linked. <Link to="/kb">Browse the knowledge base</Link> to link one.
              </p>
            )}
          </section>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${t.number}?`}
        body="This soft-deletes the ticket. It will disappear from lists and queues."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          del.mutate();
        }}
      />
    </>
  );
}
