import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { ConfirmDialog, Empty, Modal, PageHead, Skeletons } from '../components/ui';
import { useApp } from '../hooks/app';
import type { AdminRecord } from '../types';

interface FieldDef {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'textarea' | 'select' | 'checkbox' | 'password';
  hideInTable?: boolean;
  hideInForm?: boolean;
  options?: string[];
}
interface ResourceDef {
  id: string;
  label: string;
  fields: FieldDef[];
  readOnly?: boolean;
}
const RESOURCES: ResourceDef[] = [
  {
    id: 'categories',
    label: 'Categories',
    fields: [
      { key: 'name', label: 'Name' },
      { key: 'description', label: 'Description' },
    ],
  },
  {
    id: 'priorities',
    label: 'Priorities',
    fields: [
      { key: 'name', label: 'Name' },
      { key: 'value', label: 'Value (1–5)', type: 'number' },
    ],
  },
  {
    id: 'states',
    label: 'States',
    fields: [
      { key: 'name', label: 'Key' },
      { key: 'label', label: 'Label' },
      { key: 'active', label: 'Active', type: 'checkbox' },
    ],
  },
  {
    id: 'sla-definitions',
    label: 'SLA definitions',
    fields: [
      { key: 'name', label: 'Name' },
      {
        key: 'module',
        label: 'Module',
        type: 'select',
        options: ['incident', 'service_request', 'problem', 'change'],
      },
      { key: 'priority', label: 'Priority', type: 'number' },
      { key: 'response_hours', label: 'Response (hours)', type: 'number' },
      { key: 'resolution_hours', label: 'Resolution (hours)', type: 'number' },
      { key: 'pause_on_hold', label: 'Pause on hold', type: 'checkbox' },
    ],
  },
  {
    id: 'business-calendars',
    label: 'Business calendars',
    fields: [
      { key: 'name', label: 'Name' },
      { key: 'timezone', label: 'Timezone' },
      { key: 'working_hours', label: 'Working hours' },
      { key: 'holidays', label: 'Holidays', type: 'textarea' },
    ],
  },
  {
    id: 'email-templates',
    label: 'Email templates',
    fields: [
      { key: 'name', label: 'Name' },
      { key: 'event', label: 'Event' },
      { key: 'subject', label: 'Subject' },
      { key: 'body', label: 'Body', type: 'textarea' },
    ],
  },
  {
    id: 'users',
    label: 'Users',
    fields: [
      { key: 'name', label: 'Name' },
      { key: 'email', label: 'Email' },
      { key: 'role', label: 'Role', type: 'select', options: ['end_user', 'agent', 'team_lead', 'admin'] },
      { key: 'group', label: 'Assignment group', type: 'select', options: [''], hideInTable: true },
      { key: 'group_name', label: 'Group', hideInForm: true },
      { key: 'password', label: 'Password', type: 'password', hideInTable: true },
      { key: 'is_active', label: 'Active', type: 'checkbox' },
    ],
  },
  {
    id: 'groups',
    label: 'Groups',
    fields: [
      { key: 'name', label: 'Name' },
      { key: 'description', label: 'Description' },
    ],
  },
];

function ResourcePanel({ def }: { def: ResourceDef }) {
  const qc = useQueryClient();
  const { toast } = useApp();
  const [editing, setEditing] = useState<AdminRecord | 'new' | null>(null);
  const [form, setForm] = useState<Record<string, string | boolean>>({});
  const [deleting, setDeleting] = useState<AdminRecord | null>(null);
  const q = useQuery({ queryKey: ['admin', def.id], queryFn: () => api.adminList(def.id) });
  const groupsQ = useQuery({
    queryKey: ['admin', 'groups'],
    queryFn: () => api.adminList('groups'),
    enabled: def.id === 'users',
  });
  const fields = def.fields.map((f) =>
    f.key === 'group'
      ? { ...f, options: ['', ...(groupsQ.data ?? []).map((g) => `${g.id}:${g.name}`)] }
      : f,
  );
  const invalidate = () => qc.invalidateQueries({ queryKey: ['admin', def.id] });
  const onErr = (e: unknown) => toast(e instanceof Error ? e.message : 'Action failed', 'error');
  const save = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {};
      fields.filter((f) => !f.hideInForm).forEach((f) => {
        payload[f.key] =
          f.type === 'number'
            ? Number(form[f.key] ?? 0)
            : f.type === 'checkbox'
              ? Boolean(form[f.key])
              : String(form[f.key] ?? '');
      });
      return editing === 'new'
        ? api.adminCreate(def.id, payload)
        : api.adminUpdate(def.id, (editing as AdminRecord).id, payload);
    },
    onSuccess: () => {
      toast('Saved');
      setEditing(null);
      invalidate();
    },
    onError: onErr,
  });
  const del = useMutation({
    mutationFn: (id: number) => api.adminDelete(def.id, id),
    onSuccess: () => {
      toast('Deleted');
      invalidate();
    },
    onError: onErr,
  });
  const openEditor = (rec: AdminRecord | 'new') => {
    setEditing(rec);
    const init: Record<string, string | boolean> = {};
    def.fields.forEach((f) => {
      init[f.key] =
        rec === 'new'
          ? f.type === 'checkbox'
            ? true
            : ''
          : f.type === 'checkbox'
            ? Boolean(rec[f.key])
            : String(rec[f.key] ?? '');
    });
    setForm(init);
  };
  const rows = q.data ?? [];
  return (
    <section className="card" aria-label={def.label}>
      <div className="spread">
        <h2 style={{ margin: 0 }}>{def.label}</h2>
        <button className="btn small" onClick={() => openEditor('new')}>
          + Add
        </button>
      </div>
      {q.isLoading && <Skeletons n={3} />}
      {!q.isLoading && rows.length === 0 && <Empty title={`No ${def.label.toLowerCase()} yet`} />}
      {rows.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table aria-label={def.label}>
            <thead>
              <tr>
                {def.fields.filter((f) => !f.hideInTable).map((f) => (
                  <th key={f.key}>{f.label}</th>
                ))}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  {def.fields.filter((f) => !f.hideInTable).map((f) => (
                    <td key={f.key}>
                      {typeof r[f.key] === 'boolean' ? (r[f.key] ? 'Yes' : 'No') : String(r[f.key] ?? '—')}
                    </td>
                  ))}
                  <td>
                    <div className="row">
                      <button className="btn secondary small" onClick={() => openEditor(r)}>
                        Edit
                      </button>
                      <button className="btn ghost small" onClick={() => setDeleting(r)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal
        open={editing !== null}
        title={editing === 'new' ? `Add ${def.label}` : `Edit ${def.label}`}
        onClose={() => setEditing(null)}
      >
        <form
          className="grid"
          style={{ marginTop: 14 }}
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          {fields.filter((f) => !f.hideInForm).map((f) => (
            <div className="field" key={f.key}>
              {f.type === 'checkbox' ? (
                <label className="row" style={{ gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(form[f.key])}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.checked })}
                  />{' '}
                  {f.label}
                </label>
              ) : (
                <>
                  <label htmlFor={`admin-${f.key}`}>{f.label}</label>
                  {f.type === 'textarea' ? (
                    <textarea
                      id={`admin-${f.key}`}
                      className="input"
                      value={String(form[f.key] ?? '')}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    />
                  ) : f.type === 'select' ? (
                    <select
                      id={`admin-${f.key}`}
                      className="input"
                      value={String(form[f.key] ?? f.options?.[0] ?? '')}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    >
                      {(f.options ?? []).map((o) => (
                        <option key={o} value={o}>
                          {o === '' ? 'No group' : o.includes(':') && f.key === 'group' ? o.split(':').slice(1).join(':') : o}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`admin-${f.key}`}
                      className="input"
                      type={f.type === 'number' ? 'number' : f.type === 'password' ? 'password' : 'text'}
                      autoComplete={f.type === 'password' ? 'new-password' : undefined}
                      placeholder={
                        f.type === 'password'
                          ? editing === 'new'
                            ? 'Minimum 8 characters'
                            : 'Leave blank to keep current password'
                          : undefined
                      }
                      minLength={f.type === 'password' ? 8 : undefined}
                      required={f.key === 'name' || (f.type === 'password' && editing === 'new')}
                      value={String(form[f.key] ?? '')}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    />
                  )}
                </>
              )}
            </div>
          ))}
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn secondary" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button className="btn" type="submit" disabled={save.isPending}>
              Save
            </button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={deleting !== null}
        title="Delete record?"
        body="This removes the configuration record. Existing tickets keep their values."
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) del.mutate(deleting.id);
          setDeleting(null);
        }}
      />
    </section>
  );
}

export default function Admin() {
  const { user } = useApp();
  const [tab, setTab] = useState(RESOURCES[0].id);
  if (user?.role !== 'admin') {
    return (
      <>
        <PageHead title="Admin" />
        <div className="card">
          <Empty
            title="Access denied"
            hint="Administration is restricted to the admin role. Sign in as admin@itsm.local in demo mode to explore it."
          />
        </div>
      </>
    );
  }
  const def = RESOURCES.find((r) => r.id === tab) ?? RESOURCES[0];
  return (
    <>
      <PageHead title="Admin" subtitle="Configure the platform — no code changes required." />
      <div className="tabs" role="tablist" aria-label="Admin sections" style={{ marginBottom: 16 }}>
        {RESOURCES.map((r) => (
          <button key={r.id} role="tab" aria-selected={tab === r.id} onClick={() => setTab(r.id)}>
            {r.label}
          </button>
        ))}
      </div>
      <ResourcePanel key={def.id} def={def} />
    </>
  );
}
