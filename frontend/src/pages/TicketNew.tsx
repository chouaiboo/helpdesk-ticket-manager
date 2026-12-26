import { useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { PageHead, PriorityBadge } from '../components/ui';
import { useApp } from '../hooks/app';
import { CATEGORIES, TYPE_LABELS, priorityFromMatrix, type Group, type Ticket } from '../types';

export default function TicketNew() {
  const navigate = useNavigate();
  const { toast } = useApp();
  const groups = useQuery({ queryKey: ['groups'], queryFn: () => api.groups() as Promise<Group[]> });
  const [form, setForm] = useState({
    type: 'incident',
    short_description: '',
    description: '',
    category: 'Software',
    subcategory: 'Application',
    impact: 2,
    urgency: 2,
    channel: 'portal',
    group_id: '',
  });
  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));
  const priority = priorityFromMatrix(form.impact, form.urgency);
  const create = useMutation({
    mutationFn: () =>
      api.createTicket({
        ...form,
        group_id: form.group_id ? Number(form.group_id) : undefined,
      }) as Promise<Ticket>,
    onSuccess: (t) => {
      toast(`${t.number} created`);
      navigate(`/tickets/${t.id}`);
    },
    onError: (e) => toast(e instanceof Error ? e.message : 'Create failed', 'error'),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate();
  };

  return (
    <>
      <PageHead title="New ticket" subtitle="Priority is derived live from the impact × urgency matrix." />
      <form className="card grid" onSubmit={submit} aria-label="Create ticket">
        <div className="form-grid">
          <div className="field">
            <label htmlFor="type">Type</label>
            <select
              id="type"
              className="input"
              value={form.type}
              onChange={(e) => set('type', e.target.value)}
            >
              {Object.entries(TYPE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="category">Category</label>
            <select
              id="category"
              className="input"
              value={form.category}
              onChange={(e) => {
                set('category', e.target.value);
                set('subcategory', CATEGORIES[e.target.value][0]);
              }}
            >
              {Object.keys(CATEGORIES).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="subcategory">Subcategory</label>
            <select
              id="subcategory"
              className="input"
              value={form.subcategory}
              onChange={(e) => set('subcategory', e.target.value)}
            >
              {(CATEGORIES[form.category] ?? []).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="channel">Channel</label>
            <select
              id="channel"
              className="input"
              value={form.channel}
              onChange={(e) => set('channel', e.target.value)}
            >
              {['portal', 'email', 'phone', 'chat'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="group">Assignment group</label>
            <select
              id="group"
              className="input"
              value={form.group_id}
              onChange={(e) => set('group_id', e.target.value)}
            >
              <option value="">Auto (Service Desk)</option>
              {(groups.data ?? []).map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="short">Short description</label>
          <input
            id="short"
            className="input"
            required
            maxLength={160}
            value={form.short_description}
            onChange={(e) => set('short_description', e.target.value)}
            placeholder="e.g. VPN drops every few minutes"
          />
        </div>
        <div className="field">
          <label htmlFor="desc">Description</label>
          <textarea
            id="desc"
            className="input"
            required
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="What happened, who is affected, what have you tried?"
          />
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="impact">Impact</label>
            <select
              id="impact"
              className="input"
              value={form.impact}
              onChange={(e) => set('impact', Number(e.target.value))}
            >
              <option value={1}>1 — High (many users)</option>
              <option value={2}>2 — Medium</option>
              <option value={3}>3 — Low (single user)</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="urgency">Urgency</label>
            <select
              id="urgency"
              className="input"
              value={form.urgency}
              onChange={(e) => set('urgency', Number(e.target.value))}
            >
              <option value={1}>1 — High (work stopped)</option>
              <option value={2}>2 — Medium</option>
              <option value={3}>3 — Low</option>
            </select>
          </div>
          <div className="field">
            <span style={{ fontWeight: 650, fontSize: 14 }}>Derived priority</span>
            <div className="row" aria-live="polite">
              <PriorityBadge p={priority} />
              <span className="muted small">
                Impact {form.impact} × Urgency {form.urgency}
              </span>
            </div>
          </div>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button className="btn" type="submit" disabled={create.isPending}>
            {create.isPending ? 'Creating…' : 'Create ticket'}
          </button>
        </div>
      </form>
    </>
  );
}
