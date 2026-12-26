import { demoApi } from './demo';
import type { AdminRecord, TicketFilters, TicketState, UserRef } from '../types';

const BASE = (import.meta.env.VITE_API_URL as string | undefined) || '/api';
export const envDemo = import.meta.env.VITE_DEMO_MODE === 'true';
export const isDemo = () => envDemo || localStorage.getItem('northdesk_demo') === '1';
export const setDemo = (on: boolean) =>
  on ? localStorage.setItem('northdesk_demo', '1') : localStorage.removeItem('northdesk_demo');
export const getToken = () => localStorage.getItem('northdesk_token');
export const setSession = (token: string, user: UserRef) => {
  localStorage.setItem('northdesk_token', token);
  localStorage.setItem('northdesk_user', JSON.stringify(user));
};
export const clearSession = () => {
  localStorage.removeItem('northdesk_token');
  localStorage.removeItem('northdesk_user');
  setDemo(false);
};
export const storedUser = (): UserRef | null => {
  try {
    return JSON.parse(localStorage.getItem('northdesk_user') || 'null');
  } catch {
    return null;
  }
};

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init.headers as Record<string, string>),
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.body && !(init.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  if (res.status === 401 && !path.startsWith('/auth/login')) {
    // Stale/expired session: clear it and go back to login instead of error screens.
    localStorage.removeItem('northdesk_token');
    localStorage.removeItem('northdesk_user');
    if (location.pathname !== '/login') location.assign('/login');
    throw new Error('Session expired — please sign in again.');
  }
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const j = await res.json();
      msg = j.message || msg;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  if (res.status === 204) return undefined as T;
  const json = await res.json();
  // Laravel resources wrap payloads in {data: ...}; paginated lists keep
  // {data, meta} so pages can read pagination. Everything else unwraps.
  return (json.data !== undefined && json.meta === undefined ? json.data : json) as T;
}
const qs = (f: Record<string, unknown>) => {
  const p = new URLSearchParams();
  Object.entries(f).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) p.set(k, String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : '';
};
const json = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });
// List endpoints may be paginated ({data, meta}) or plain arrays — normalize to arrays.
async function list<T>(path: string): Promise<T[]> {
  const r = (await req(path)) as { data?: T[] } | T[];
  return Array.isArray(r) ? r : (r.data ?? []);
}

function calendarPayload(p: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { name: p.name, timezone: p.timezone };
  // Working hours edited as "Mon, Tue 09:00-17:00" or kept from _start/_end.
  const wh = String(p.working_hours ?? '');
  const times = wh.match(/(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/);
  out.start_time = times ? times[1] : (p._start_time ?? '09:00');
  out.end_time = times ? times[2] : (p._end_time ?? '17:00');
  const dayMap: Record<string, number> = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 7 };
  const days = Object.keys(dayMap).filter((d) => wh.toLowerCase().includes(d)).map((d) => dayMap[d]);
  out.working_days = days.length ? days : (p._working_days ?? [1, 2, 3, 4, 5]);
  out.holidays = String(p.holidays ?? '')
    .split('\n').map((l) => l.trim()).filter((l) => /^\d{4}-\d{2}-\d{2}/.test(l))
    .map((l) => ({ date: l.slice(0, 10), name: l.slice(10).trim() || 'Holiday' }));
  return out;
}
function slaPayload(r: string, p: Record<string, unknown>): Record<string, unknown> {
  if (r === 'business-calendars') return calendarPayload(p);
  if (r === 'users') {
    const { group, ...rest } = p;
    const gid = parseInt(String(group ?? '').split(':')[0], 10);
    return { ...rest, group_id: Number.isFinite(gid) ? gid : null };
  }
  if (r !== 'sla-definitions') return p;
  return {
    type: p.module,
    priority: Number(p.priority),
    response_minutes: Math.round(Number(p.response_hours) * 60),
    resolution_minutes: Math.round(Number(p.resolution_hours) * 60),
    pause_on_hold: Boolean(p.pause_on_hold),
  };
}
export const api = {
  async login(email: string, password: string) {
    if (envDemo) {
      setDemo(true);
      return demoApi.login(email, password);
    }
    setDemo(false);
    return req<{ token: string; user: UserRef }>('/auth/login', json({ email, password }));
  },
  async forgotPassword(email: string) {
    return req<{ message: string }>('/auth/forgot-password', json({ email }));
  },
  async resetPassword(email: string, token: string, password: string) {
    return req<{ message: string }>(
      '/auth/reset-password',
      json({ email, token, password, password_confirmation: password }),
    );
  },
  async exploreDemo(email = 'agent@itsm.local') {
    setDemo(true);
    return demoApi.login(email, 'password');
  },
  me: () => (isDemo() ? demoApi.me() : req('/auth/me')),
  logout: async () => {
    if (!isDemo()) {
      try {
        await req('/auth/logout', { method: 'POST' });
      } catch {
        /* ignore */
      }
    }
    clearSession();
  },
  notifications: () => (isDemo() ? demoApi.notifications() : req('/notifications')),
  readNotification: (id: number) => (isDemo() ? demoApi.readNotification(id) : req(`/notifications/${id}/read`, { method: 'POST' })),
  readAllNotifications: () => (isDemo() ? demoApi.readAllNotifications() : req('/notifications/read-all', { method: 'POST' })),
  recentTickets: () => (isDemo() ? demoApi.recentTickets() : list('/me/recent-tickets')),
  listTickets: (f: TicketFilters) =>
    isDemo() ? demoApi.listTickets(f) : req(`/tickets${qs(f as Record<string, unknown>)}`),
  getTicket: (id: number) => (isDemo() ? demoApi.getTicket(id) : req(`/tickets/${id}`)),
  createTicket: (p: Record<string, unknown>) =>
    isDemo() ? demoApi.createTicket(p) : req('/tickets', json(p)),
  updateTicket: (id: number, p: Record<string, unknown>) =>
    isDemo()
      ? demoApi.updateTicket(id, p)
      : req(`/tickets/${id}`, { method: 'PATCH', body: JSON.stringify(p) }),
  deleteTicket: (id: number) =>
    isDemo() ? demoApi.deleteTicket(id) : req(`/tickets/${id}`, { method: 'DELETE' }),
  transition: (id: number, state: TicketState, note?: string) =>
    isDemo() ? demoApi.transition(id, state, note) : req(`/tickets/${id}/transition`, json({ state, note })),
  assign: (id: number, p: { assigned_to?: number; group_id?: number; strategy?: string }) =>
    isDemo() ? demoApi.assign(id, p) : req(`/tickets/${id}/assign`, json(p)),
  listActivity: (id: number) => (isDemo() ? demoApi.listActivity(id) : list(`/tickets/${id}/activity`)),
  addActivity: (id: number, body: string, visibility: 'internal' | 'customer') =>
    isDemo()
      ? demoApi.addActivity(id, body, visibility)
      : req(`/tickets/${id}/activity`, json({ body, visibility })),
  listAttachments: (id: number) =>
    isDemo() ? demoApi.listAttachments(id) : list(`/tickets/${id}/attachments`),
  uploadAttachment: (id: number, file: File) => {
    if (isDemo()) return demoApi.uploadAttachment(id, file);
    const fd = new FormData();
    fd.append('file', file);
    return req(`/tickets/${id}/attachments`, { method: 'POST', body: fd });
  },
  audit: (id: number) => (isDemo() ? demoApi.audit(id) : list(`/tickets/${id}/audit`)),
  users: () => (isDemo() ? demoApi.users() : list('/users')),
  groups: () => (isDemo() ? demoApi.groups() : list('/groups')),
  createGroup: (p: Record<string, unknown>) => (isDemo() ? demoApi.createGroup(p) : req('/groups', json(p))),
  queues: () => (isDemo() ? demoApi.queues() : list('/queues')),
  savedFilters: () => (isDemo() ? demoApi.savedFilters() : list('/saved-filters')),
  createSavedFilter: (name: string, filters: Record<string, string>) =>
    isDemo() ? demoApi.createSavedFilter(name, filters) : req('/saved-filters', json({ name, filters })),
  deleteSavedFilter: (id: number) =>
    isDemo() ? demoApi.deleteSavedFilter(id) : req(`/saved-filters/${id}`, { method: 'DELETE' }),
  dashboard: () => (isDemo() ? demoApi.dashboard() : req('/dashboard/summary')),
  kbList: (search = '', category = '') =>
    isDemo() ? demoApi.kbList(search, category) : list(`/kb/articles${qs({ search, category })}`),
  kbGet: (id: number) => (isDemo() ? demoApi.kbGet(id) : req(`/kb/articles/${id}`)),
  kbCreate: (p: Record<string, unknown>) => (isDemo() ? demoApi.kbCreate(p) : req('/kb/articles', json(p))),
  kbUpdate: (id: number, p: Record<string, unknown>) =>
    isDemo()
      ? demoApi.kbUpdate(id, p)
      : req(`/kb/articles/${id}`, { method: 'PATCH', body: JSON.stringify(p) }),
  kbDelete: (id: number) =>
    isDemo() ? demoApi.kbDelete(id) : req(`/kb/articles/${id}`, { method: 'DELETE' }),
  kbComments: (id: number) => (isDemo() ? demoApi.kbComments(id) : list(`/kb/articles/${id}/comments`)),
  kbAddComment: (id: number, body: string) =>
    isDemo() ? demoApi.kbAddComment(id, body) : req(`/kb/articles/${id}/comments`, json({ body })),
  kbFlag: (id: number) =>
    isDemo() ? demoApi.kbFlag(id) : req(`/kb/articles/${id}/flag`, { method: 'POST' }),
  kbLink: (id: number, ticket_id: number) =>
    isDemo() ? demoApi.kbLink(id, ticket_id) : req(`/kb/articles/${id}/link`, json({ ticket_id })),
  linkedKb: (ticketId: number) => (isDemo() ? demoApi.linkedKb(ticketId) : list(`/tickets/${ticketId}/kb`)),
  async exportCsv(f: TicketFilters): Promise<Blob> {
    if (isDemo()) return demoApi.exportCsv(f);
    const res = await fetch(`${BASE}/reports/tickets.csv${qs(f as Record<string, unknown>)}`, {
      headers: { Authorization: `Bearer ${getToken()}`, Accept: 'text/csv' },
    });
    if (!res.ok) throw new Error(`Export failed (${res.status})`);
    return res.blob();
  },
  adminList: async (r: string): Promise<AdminRecord[]> => {
    if (isDemo()) return demoApi.adminList(r);
    if (r === 'users') {
      const rows = (await list<Record<string, unknown>>('/admin/users?per_page=200')) as Record<string, unknown>[];
      return rows.map((x) => {
        const groups = Array.isArray(x.groups) ? (x.groups as { id: number; name: string }[]) : [];
        return { ...x, group: groups[0] ? `${groups[0].id}:${groups[0].name}` : '',
          group_name: groups.map((g) => g.name).join(', ') || '—' };
      }) as unknown as AdminRecord[];
    }
    if (r === 'business-calendars') {
      const rows = (await list<Record<string, unknown>>('/admin/business-calendars')) as Record<string, unknown>[];
      const dayNames = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      return rows.map((x) => {
        const days = Array.isArray(x.working_days) ? (x.working_days as number[]) : [];
        const holidays = Array.isArray(x.holidays) ? (x.holidays as { date: string; name: string }[]) : [];
        return {
          id: x.id, name: x.name, timezone: x.timezone,
          working_hours: `${days.map((d) => dayNames[d]).join(', ')} ${String(x.start_time).slice(0, 5)}–${String(x.end_time).slice(0, 5)}`,
          holidays: holidays.map((h) => `${String(h.date).slice(0, 10)} ${h.name}`).join('\n') || '—',
          _start_time: String(x.start_time).slice(0, 5), _end_time: String(x.end_time).slice(0, 5),
          _working_days: days,
        };
      }) as AdminRecord[];
    }
    if (r === 'sla-definitions') {
      const rows = (await list<Record<string, unknown>>('/admin/sla-definitions')) as Record<string, unknown>[];
      return rows.map((x) => ({
        id: x.id,
        name: `${x.type} P${x.priority}`,
        module: x.type,
        priority: x.priority,
        response_hours: Number(x.response_minutes) / 60,
        resolution_hours: Number(x.resolution_minutes) / 60,
        pause_on_hold: x.pause_on_hold,
      })) as AdminRecord[];
    }
    const res = (await req(`/admin/${r}`)) as
      | AdminRecord[]
      | { data?: AdminRecord[]; value?: Record<string, unknown>[] };
    if (Array.isArray(res)) return res;
    if (Array.isArray(res.data)) return res.data;
    // Config-table resources (priorities/states) come back as {key, value:[...]}.
    return (res.value ?? []).map((v, i) => ({
      id: typeof v.value === 'number' ? v.value : i + 1,
      name: String(v.label ?? v.value ?? i + 1),
      ...v,
    })) as AdminRecord[];
  },
  adminCreate: (r: string, p: Record<string, unknown>) =>
    isDemo() ? demoApi.adminCreate(r, p) : req(`/admin/${r}`, json(slaPayload(r, p))),
  adminUpdate: (r: string, id: number, p: Record<string, unknown>) =>
    isDemo()
      ? demoApi.adminUpdate(r, id, p)
      : req(`/admin/${r}/${id}`, { method: 'PATCH', body: JSON.stringify(slaPayload(r, p)) }),
  logs: (f: { search?: string; action?: string; page?: number }) =>
    isDemo() ? demoApi.logs(f) : req(`/admin/logs${qs(f as Record<string, unknown>)}`),
  adminDelete: (r: string, id: number) =>
    isDemo() ? demoApi.adminDelete(r, id) : req(`/admin/${r}/${id}`, { method: 'DELETE' }),
};
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
