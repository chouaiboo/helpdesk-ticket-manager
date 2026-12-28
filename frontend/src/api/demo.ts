import type {
  Activity,
  AdminRecord,
  Attachment,
  AuditEntry,
  Category,
  DashboardSummary,
  Group,
  KbArticle,
  KbComment,
  Queue,
  SavedFilter,
  Ticket,
  TicketFilters,
  TicketList,
  TicketState,
  User,
} from '../types';
import { priorityFromMatrix, TRANSITIONS } from '../types';

// Deterministic seeded demo store — same shape as the REST API.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261225);
const pick = <T>(a: T[]): T => a[Math.floor(rnd() * a.length)];
const ri = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));

export const DEMO_USERS: User[] = [
  { id: 1, name: 'Othmane Rmaily', email: 'admin@itsm.local', role: 'admin', active: true },
  { id: 2, name: 'Lena Lead', email: 'lead@itsm.local', role: 'team_lead', active: true },
  { id: 3, name: 'Alex Agent', email: 'agent@itsm.local', role: 'agent', active: true },
  { id: 4, name: 'Uma User', email: 'user@itsm.local', role: 'end_user', active: true },
  { id: 5, name: 'Sam Support', email: 'sam@itsm.local', role: 'agent', active: true },
  { id: 6, name: 'Nora Network', email: 'nora@itsm.local', role: 'agent', active: true },
  { id: 7, name: 'Ben Builder', email: 'ben@itsm.local', role: 'agent', active: true },
  { id: 8, name: 'Mia Manager', email: 'mia@itsm.local', role: 'team_lead', active: true },
  { id: 9, name: 'Omar Ops', email: 'omar@itsm.local', role: 'agent', active: true },
  { id: 10, name: 'Eva Employee', email: 'eva@itsm.local', role: 'end_user', active: true },
  { id: 11, name: 'Tom Trader', email: 'tom@itsm.local', role: 'end_user', active: true },
  { id: 12, name: 'Ivy Intern', email: 'ivy@itsm.local', role: 'end_user', active: true },
];
const ref = (u: User) => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const agents = DEMO_USERS.filter((u) => u.role === 'agent' || u.role === 'team_lead');
const endUsers = DEMO_USERS.filter((u) => u.role === 'end_user');

let groups: Group[] = [
  { id: 1, name: 'Service Desk', description: 'First line support', member_ids: [2, 3, 5] },
  { id: 2, name: 'Network Operations', description: 'Connectivity and VPN', member_ids: [6, 9] },
  { id: 3, name: 'Workplace Services', description: 'Devices and desks', member_ids: [3, 7] },
  { id: 4, name: 'Applications', description: 'Business applications', member_ids: [5, 8, 9] },
  { id: 5, name: 'Security & Access', description: 'Accounts, MFA, permissions', member_ids: [2, 6] },
];

const SUBJECTS: [string, string, string][] = [
  ['VPN drops every few minutes', 'Network', 'VPN'],
  ['Laptop will not boot after update', 'Hardware', 'Laptop'],
  ['Outlook keeps asking for password', 'Software', 'Email'],
  ['Printer on floor 3 jams constantly', 'Hardware', 'Printer'],
  ['Need access to finance shared drive', 'Access', 'Permissions'],
  ['Password reset for new starter', 'Access', 'Password'],
  ['Wi-Fi dead zone in meeting room B', 'Network', 'Wi-Fi'],
  ['Request second monitor', 'Workplace', 'Desk setup'],
  ['CRM export fails with timeout', 'Software', 'Application'],
  ['MFA token lost — need re-enrolment', 'Access', 'MFA'],
  ['Slow logon since Monday', 'Software', 'Operating System'],
  ['Phone headset crackling', 'Hardware', 'Phone'],
  ['New laptop for onboarding', 'Hardware', 'Laptop'],
  ['Software licence renewal request', 'Software', 'Licensing'],
  ['Internet outage in annex building', 'Network', 'Internet'],
  ['Meeting room display no signal', 'Workplace', 'Meeting room'],
  ['Account locked after travel', 'Access', 'Account'],
  ['Docking station not charging', 'Hardware', 'Peripheral'],
  ['Email mailbox quota full', 'Software', 'Email'],
  ['Repeated blue screens on design PC', 'Hardware', 'Laptop'],
  ['Change: upgrade core switch firmware', 'Network', 'LAN'],
  ['Problem: recurring VPN gateway failures', 'Network', 'VPN'],
  ['Request Adobe licence', 'Software', 'Licensing'],
  ['Shared mailbox permissions change', 'Access', 'Permissions'],
];
const TYPES = [
  'incident',
  'incident',
  'incident',
  'service_request',
  'service_request',
  'problem',
  'change',
] as const;
const STATES: TicketState[] = [
  'new',
  'assigned',
  'in_progress',
  'in_progress',
  'on_hold',
  'resolved',
  'resolved',
  'closed',
  'cancelled',
];
const PREFIX: Record<string, string> = {
  incident: 'INC',
  service_request: 'REQ',
  problem: 'PRB',
  change: 'CHG',
};
const counters: Record<string, number> = { INC: 1000, REQ: 1000, PRB: 1000, CHG: 1000 };

function makeTickets(): Ticket[] {
  const now = Date.now();
  return Array.from({ length: 200 }, (_, i) => {
    const [subj, cat, sub] = pick(SUBJECTS);
    const type = pick([...TYPES]);
    const impact = ri(1, 3);
    const urgency = ri(1, 3);
    const priority = priorityFromMatrix(impact, urgency);
    const state = pick(STATES);
    const isOpenState = !['resolved', 'closed', 'cancelled'].includes(state);
    const group = pick(groups);
    const assigned = state === 'new' && rnd() < 0.6 ? null : pick(agents);
    const factor = type === 'change' || type === 'problem' ? 2 : 1;
    const respH = [0.5, 1, 4, 8, 24][priority - 1] * factor;
    const resH = [4, 8, 24, 72, 120][priority - 1] * factor;
    // Open ages scale with the SLA window: most inside policy, ~12% breached.
    const created = isOpenState
      ? now - resH * (rnd() < 0.12 ? 1.1 + rnd() : 0.05 + rnd() * 0.85) * 3600_000
      : now - ri(24, 24 * 30) * 3600_000;
    const open = !['resolved', 'closed', 'cancelled'].includes(state);
    // Due dates come straight from the SLA policy for this module+priority.
    const resDue = created + resH * 3600_000;
    const respDue = Math.min(created + respH * 3600_000, resDue);
    const resBreached = open && resDue < now;
    const near = open && !resBreached && resDue - created > 0 && (now - created) / (resDue - created) >= 0.75;
    const resolvedAt = ['resolved', 'closed'].includes(state)
      ? Math.min(now - 3600_000, created + resH * (rnd() < 0.88 ? 0.2 + rnd() * 0.7 : 1.1 + rnd() * 0.5) * 3600_000)
      : null;
    counters[PREFIX[type]] += 1;
    return {
      id: i + 1,
      number: `${PREFIX[type]}${counters[PREFIX[type]]}`,
      type,
      short_description: subj,
      description: `${subj}. Reported by the caller; initial triage notes attached. Impact assessed with the user and next steps agreed.`,
      category: cat,
      subcategory: sub,
      impact,
      urgency,
      priority,
      state,
      channel: pick(['portal', 'email', 'phone', 'chat']),
      caller: ref(pick(endUsers)),
      assigned_to: assigned ? ref(assigned) : null,
      assignment_group: { id: group.id, name: group.name },
      sla: {
        response_due_at: new Date(respDue).toISOString(),
        resolution_due_at: new Date(resDue).toISOString(),
        response_breached: open && respDue < now && state === 'new',
        resolution_breached: resBreached,
        paused: state === 'on_hold',
        response_state:
          state !== 'new' ? 'met' : respDue < now ? 'breached' : 'ok',
        resolution_state:
          state === 'on_hold' ? 'paused' : resBreached ? 'breached' : near ? 'near_breach' : open ? 'ok' : 'met',
        first_response_at: state !== 'new' ? new Date(created + 1800_000).toISOString() : null,
        state:
          state === 'on_hold'
            ? 'paused'
            : resBreached
              ? 'breached'
              : near
                ? 'near_breach'
                : open
                  ? 'ok'
                  : 'met',
      },
      resolved_at: resolvedAt ? new Date(resolvedAt).toISOString() : null,
      closed_at: state === 'closed' && resolvedAt ? new Date(resolvedAt + 86400_000).toISOString() : null,
      created_at: new Date(created).toISOString(),
      updated_at: new Date(
        resolvedAt ?? Math.min(now - 1800_000, created + Math.max(1800_000, (now - created) * (0.3 + rnd() * 0.5))),
      ).toISOString(),
      activity_count: ri(0, 6),
    } satisfies Ticket;
  }).sort((a, b) => b.created_at.localeCompare(a.created_at));
}

let tickets: Ticket[] = makeTickets();
let nextTicketId = 201;
const activity = new Map<number, Activity[]>();
const attachments = new Map<number, Attachment[]>();
const audit = new Map<number, AuditEntry[]>();
let savedFilters: SavedFilter[] = [
  { id: 1, name: 'My open incidents', filters: { type: 'incident', scope: 'mine' } },
  { id: 2, name: 'P1 & P2 open', filters: { priority: '1' } },
];
let kb: KbArticle[] = [
  ['How to reset your password', 'Access', 'published'],
  ['Connecting to the VPN from home', 'Network', 'published'],
  ['Setting up MFA on a new phone', 'Access', 'published'],
  ['Fixing Outlook password prompts', 'Software', 'published'],
  ['Requesting new hardware', 'Hardware', 'published'],
  ['Wi-Fi troubleshooting checklist', 'Network', 'in_review'],
  ['Printer jam clearing guide', 'Hardware', 'published'],
  ['Mailbox quota: archiving old mail', 'Software', 'draft'],
  ['Onboarding IT checklist for managers', 'Workplace', 'published'],
  ['Escalating a P1 incident', 'Process', 'published'],
  ['Shared drive permissions explained', 'Access', 'in_review'],
  ['Laptop battery care', 'Hardware', 'published'],
].map(([title, category, state], i) => ({
  id: i + 1,
  number: `KB${1001 + i}`,
  title,
  category,
  state: state as KbArticle['state'],
  body: `## ${title}\n\nFollow these steps in order. If the issue persists, open a ticket and reference this article.\n\n1. Confirm the symptom and note any error message.\n2. Apply the standard fix described by the service desk.\n3. Verify with the user before closing.`,
  author: ref(pick(agents)),
  views: ri(20, 900),
  helpful_count: ri(0, 60),
  flag_count: 0,
  created_at: new Date(Date.now() - ri(2, 90) * 86400_000).toISOString(),
  updated_at: new Date(Date.now() - ri(1, 20) * 86400_000).toISOString(),
  linked_ticket_ids: [],
}));
const kbComments = new Map<number, KbComment[]>();
let categories: Category[] = [
  { id: 1, name: 'Hardware', subcategories: ['Laptop', 'Printer', 'Phone', 'Peripheral'] },
  { id: 2, name: 'Software', subcategories: ['Application', 'Operating System', 'Licensing', 'Email'] },
  { id: 3, name: 'Network', subcategories: ['VPN', 'Wi-Fi', 'LAN', 'Internet'] },
  { id: 4, name: 'Access', subcategories: ['Account', 'Password', 'Permissions', 'MFA'] },
  { id: 5, name: 'Workplace', subcategories: ['Desk setup', 'Meeting room', 'Facilities'] },
];
const adminStore: Record<string, AdminRecord[]> = {
  'sla-definitions': ['incident', 'service_request', 'problem', 'change'].flatMap((module, mi) =>
    [1, 2, 3, 4, 5].map((p) => {
      const factor = module === 'change' || module === 'problem' ? 2 : 1;
      return {
        id: mi * 5 + p,
        name: `${module} P${p}`,
        module,
        priority: p,
        response_hours: [0.5, 1, 4, 8, 24][p - 1] * factor,
        resolution_hours: [4, 8, 24, 72, 120][p - 1] * factor,
        pause_on_hold: true,
      };
    }),
  ),
  'business-calendars': [
    {
      id: 1,
      name: 'Standard Mon–Fri',
      timezone: 'Europe/London',
      working_hours: '08:00–18:00',
      holidays: '2026-12-25, 2026-12-26, 2027-01-01',
    },
  ],
  'email-templates': [
    {
      id: 1,
      name: 'Ticket created',
      event: 'ticket.created',
      subject: 'Your ticket {{number}} was created',
      body: 'Hello {{caller}}, we received your request.',
    },
    {
      id: 2,
      name: 'Ticket resolved',
      event: 'ticket.resolved',
      subject: 'Ticket {{number}} resolved',
      body: 'Your ticket has been resolved. Reply to reopen.',
    },
    {
      id: 3,
      name: 'SLA breach warning',
      event: 'sla.near_breach',
      subject: 'SLA at risk: {{number}}',
      body: 'This ticket is close to breaching its SLA.',
    },
  ],
  priorities: [1, 2, 3, 4, 5].map((p) => ({
    id: p,
    name: `P${p} — ${['Critical', 'High', 'Moderate', 'Low', 'Planning'][p - 1]}`,
    value: p,
  })),
  states: ['new', 'assigned', 'in_progress', 'on_hold', 'resolved', 'closed', 'cancelled'].map((s, i) => ({
    id: i + 1,
    name: s,
    label: s.replace('_', ' '),
    active: true,
  })),
};
let rrIndex = 0;
const delay = () => new Promise((r) => setTimeout(r, 120));
function currentUser(): User {
  try {
    const u = JSON.parse(localStorage.getItem('northdesk_user') || 'null');
    if (u) return u;
  } catch {
    /* ignore */
  }
  return DEMO_USERS[0];
}
function seedActivity(t: Ticket): Activity[] {
  if (!activity.has(t.id)) {
    activity.set(t.id, [
      {
        id: 1,
        ticket_id: t.id,
        author: t.caller,
        body: 'Ticket raised via the portal. Happy to provide screenshots if useful.',
        visibility: 'customer',
        created_at: t.created_at,
      },
      ...(t.assigned_to
        ? [
            {
              id: 2,
              ticket_id: t.id,
              author: t.assigned_to,
              body: 'Triaged and reproduced. Checking recent changes before next step.',
              visibility: 'internal' as const,
              created_at: new Date(Date.parse(t.created_at) + 3600_000).toISOString(),
            },
          ]
        : []),
    ]);
    audit.set(t.id, [
      { id: 1, field: 'state', old_value: null, new_value: 'new', actor: t.caller, created_at: t.created_at },
      {
        id: 2,
        field: 'priority',
        old_value: null,
        new_value: `P${t.priority}`,
        actor: t.assigned_to ?? t.caller,
        created_at: t.created_at,
      },
      {
        id: 3,
        field: 'state',
        old_value: 'new',
        new_value: t.state,
        actor: t.assigned_to ?? t.caller,
        created_at: new Date(Date.parse(t.created_at) + 1800_000).toISOString(),
      },
    ]);
    attachments.set(
      t.id,
      t.id % 4 === 0
        ? [
            {
              id: 1,
              name: 'screenshot.png',
              size: 184_320,
              mime: 'image/png',
              created_at: t.created_at,
              uploaded_by: t.caller,
            },
          ]
        : [],
    );
  }
  return activity.get(t.id)!;
}
function filterTickets(f: TicketFilters): Ticket[] {
  const me = currentUser();
  return tickets.filter((t) => {
    if (
      f.search &&
      !`${t.number} ${t.short_description} ${t.caller.name}`.toLowerCase().includes(f.search.toLowerCase())
    )
      return false;
    if (f.type && t.type !== f.type) return false;
    if (f.state && t.state !== f.state) return false;
    if (f.priority && t.priority !== Number(f.priority)) return false;
    if (f.group_id && t.assignment_group?.id !== Number(f.group_id)) return false;
    if (f.assigned_to && t.assigned_to?.id !== Number(f.assigned_to)) return false;
    if (f.scope === 'mine' && t.assigned_to?.id !== me.id && t.caller.id !== me.id) return false;
    if (f.scope === 'my_group') {
      const myGroups = groups.filter((g) => g.member_ids?.includes(me.id)).map((g) => g.id);
      if (!t.assignment_group || !myGroups.includes(t.assignment_group.id)) return false;
    }
    if (f.scope === 'unassigned' && t.assigned_to) return false;
    if (f.scope === 'breached' && !t.sla.resolution_breached) return false;
    if (f.scope === 'near_breach' && t.sla.state !== 'near_breach') return false;
    if (f.scope === 'assigned_me' && t.assigned_to?.id !== me.id) return false;
    if (f.scope === 'opened_by_me' && t.caller.id !== me.id) return false;
    if (f.scope === 'high' && !(t.priority <= 2 && !['resolved','closed','cancelled'].includes(t.state))) return false;
    if (f.scope === 'open' && ['resolved', 'closed', 'cancelled'].includes(t.state)) return false;
    return true;
  });
}

export const demoApi = {
  async login(email: string, password: string) {
    await delay();
    const user = DEMO_USERS.find((u) => u.email === email.toLowerCase());
    if (!user || password !== 'password')
      throw new Error('Invalid credentials. In demo mode use password "password".');
    return { token: `demo-token-${user.id}`, user: ref(user) };
  },
  async me() {
    return { user: ref(currentUser()) };
  },
  async logout() {
    /* noop */
  },
  async logs(f: { search?: string; action?: string; page?: number }) {
    await delay();
    const rows = tickets.slice(0, 80).flatMap((t, i) => [
      {
        id: `demo-${t.id}-c`, action: 'ticket.created',
        description: `${t.number} created: ${t.short_description}`,
        entity: 'ticket', entity_id: t.id, user: t.caller, ip_address: '196.75.10.' + (10 + (i % 40)),
        created_at: t.created_at,
      },
      ...(t.assigned_to ? [{
        id: `demo-${t.id}-a`, action: 'ticket.assigned_to_id',
        description: `${t.number} assigned to ${t.assigned_to.name}`,
        entity: 'ticket', entity_id: t.id, user: t.assigned_to, ip_address: null,
        created_at: t.updated_at,
      }] : []),
    ]).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const filtered = rows.filter((r) =>
      (!f.action || r.action.startsWith(f.action)) &&
      (!f.search || (r.description + r.action + (r.user?.name ?? '')).toLowerCase().includes(f.search.toLowerCase())));
    const per = 25; const page = f.page ?? 1;
    return { data: filtered.slice((page - 1) * per, page * per),
      meta: { current_page: page, last_page: Math.max(1, Math.ceil(filtered.length / per)), total: filtered.length, per_page: per } };
  },
  async listTickets(f: TicketFilters): Promise<TicketList> {
    await delay();
    const all = filterTickets(f);
    const per = f.per_page ?? 15;
    const page = f.page ?? 1;
    return {
      data: all.slice((page - 1) * per, page * per),
      meta: {
        current_page: page,
        last_page: Math.max(1, Math.ceil(all.length / per)),
        total: all.length,
        per_page: per,
      },
    };
  },
  async getTicket(id: number) {
    await delay();
    const t = tickets.find((x) => x.id === id);
    if (!t) throw new Error('Ticket not found');
    seedActivity(t);
    try {
      const key = 'northdesk_recent_' + currentUser().id;
      const prev: number[] = JSON.parse(localStorage.getItem(key) || '[]');
      localStorage.setItem(key, JSON.stringify([id, ...prev.filter((x) => x !== id)].slice(0, 10)));
    } catch { /* ignore */ }
    return t;
  },
  async notifications() {
    await delay();
    const assigned = tickets.filter((t) => t.assigned_to?.id === currentUser().id);
    const mine = (assigned.length ? assigned : tickets).slice(0, 6);
    const data = mine.map((t, i) => ({
      id: i + 1, type: i % 3 === 0 ? 'ticket.sla_breached' : 'ticket.assigned',
      title: i % 3 === 0 ? `SLA breached: ${t.number}` : `${t.number} assigned to you`,
      body: t.short_description, ticket_id: t.id, ticket_number: t.number,
      read: i > 2, created_at: t.updated_at,
    }));
    return { data, unread: data.filter((n) => !n.read).length };
  },
  async readNotification(id: number) { await delay(); void id; return { ok: true }; },
  async readAllNotifications() { await delay(); return { ok: true }; },
  async recentTickets() {
    await delay();
    try {
      const ids: number[] = JSON.parse(localStorage.getItem('northdesk_recent_' + currentUser().id) || '[]');
      return ids.map((id) => tickets.find((t) => t.id === id)).filter(Boolean);
    } catch { return []; }
  },
  async createTicket(payload: Record<string, unknown>) {
    await delay();
    const type = String(payload.type || 'incident') as Ticket['type'];
    counters[PREFIX[type]] += 1;
    const impact = Number(payload.impact || 2);
    const urgency = Number(payload.urgency || 2);
    const priority = priorityFromMatrix(impact, urgency);
    const now = new Date();
    const group = groups.find((g) => g.id === Number(payload.group_id)) ?? groups[0];
    const t: Ticket = {
      id: nextTicketId++,
      number: `${PREFIX[type]}${counters[PREFIX[type]]}`,
      type,
      short_description: String(payload.short_description || ''),
      description: String(payload.description || ''),
      category: String(payload.category || 'Software'),
      subcategory: String(payload.subcategory || ''),
      impact,
      urgency,
      priority,
      state: 'new',
      channel: String(payload.channel || 'portal'),
      caller: ref(currentUser()),
      assigned_to: null,
      assignment_group: { id: group.id, name: group.name },
      sla: {
        response_due_at: new Date(now.getTime() + [0.5, 1, 4, 8, 24][priority - 1] * (type === 'change' || type === 'problem' ? 2 : 1) * 3600_000).toISOString(),
        resolution_due_at: new Date(
          now.getTime() + [4, 8, 24, 72, 120][priority - 1] * (type === 'change' || type === 'problem' ? 2 : 1) * 3600_000,
        ).toISOString(),
        response_breached: false,
        resolution_breached: false,
        paused: false,
        state: 'ok',
      },
      resolved_at: null,
      closed_at: null,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      activity_count: 0,
    };
    tickets = [t, ...tickets];
    seedActivity(t);
    return t;
  },
  async updateTicket(id: number, payload: Record<string, unknown>) {
    const t = await this.getTicket(id);
    Object.assign(t, payload, { updated_at: new Date().toISOString() });
    if (payload.impact || payload.urgency) t.priority = priorityFromMatrix(t.impact, t.urgency);
    return t;
  },
  async deleteTicket(id: number) {
    tickets = tickets.filter((t) => t.id !== id);
  },
  async transition(id: number, state: TicketState, note?: string) {
    const t = await this.getTicket(id);
    if (!TRANSITIONS[t.state].includes(state)) throw new Error(`Cannot move from ${t.state} to ${state}`);
    const old = t.state;
    t.state = state;
    t.updated_at = new Date().toISOString();
    if (state === 'resolved') t.resolved_at = t.updated_at;
    if (state === 'closed') t.closed_at = t.updated_at;
    t.sla.paused = state === 'on_hold';
    if (state === 'on_hold') t.sla.state = 'paused';
    audit
      .get(id)
      ?.push({
        id: Date.now(),
        field: 'state',
        old_value: old,
        new_value: state,
        actor: ref(currentUser()),
        created_at: t.updated_at,
      });
    if (note) await this.addActivity(id, note, 'customer');
    return t;
  },
  async assign(id: number, payload: { assigned_to?: number; group_id?: number; strategy?: string }) {
    const t = await this.getTicket(id);
    if (payload.group_id) {
      const g = groups.find((x) => x.id === payload.group_id);
      if (g) t.assignment_group = { id: g.id, name: g.name };
    }
    if (payload.strategy === 'round_robin') {
      const members = (
        groups.find((g) => g.id === t.assignment_group?.id)?.member_ids ?? agents.map((a) => a.id)
      )
        .map((mid) => DEMO_USERS.find((u) => u.id === mid)!)
        .filter(Boolean);
      const next = members[rrIndex++ % members.length];
      t.assigned_to = ref(next);
    } else if (payload.assigned_to) {
      const u = DEMO_USERS.find((x) => x.id === payload.assigned_to);
      if (u) t.assigned_to = ref(u);
    }
    if (t.state === 'new' && t.assigned_to) t.state = 'assigned';
    t.updated_at = new Date().toISOString();
    audit
      .get(id)
      ?.push({
        id: Date.now(),
        field: 'assigned_to',
        old_value: null,
        new_value: t.assigned_to?.name ?? null,
        actor: ref(currentUser()),
        created_at: t.updated_at,
      });
    return t;
  },
  async listActivity(id: number) {
    const t = await this.getTicket(id);
    return seedActivity(t);
  },
  async addActivity(id: number, body: string, visibility: 'internal' | 'customer') {
    const t = await this.getTicket(id);
    const entry: Activity = {
      id: Date.now(),
      ticket_id: id,
      author: ref(currentUser()),
      body,
      visibility,
      created_at: new Date().toISOString(),
    };
    seedActivity(t).push(entry);
    t.activity_count += 1;
    return entry;
  },
  async listAttachments(id: number) {
    const t = await this.getTicket(id);
    seedActivity(t);
    return attachments.get(id) ?? [];
  },
  async uploadAttachment(id: number, file: File) {
    await this.getTicket(id);
    const att: Attachment = {
      id: Date.now(),
      name: file.name,
      size: file.size,
      mime: file.type,
      created_at: new Date().toISOString(),
      uploaded_by: ref(currentUser()),
    };
    attachments.set(id, [...(attachments.get(id) ?? []), att]);
    return att;
  },
  async audit(id: number) {
    const t = await this.getTicket(id);
    seedActivity(t);
    return audit.get(id) ?? [];
  },
  async users() {
    await delay();
    return DEMO_USERS;
  },
  async groups() {
    await delay();
    return groups.map((g) => ({
      ...g,
      members: (g.member_ids ?? []).map((id) => ref(DEMO_USERS.find((u) => u.id === id)!)),
      open_count: tickets.filter(
        (t) => t.assignment_group?.id === g.id && !['resolved', 'closed', 'cancelled'].includes(t.state),
      ).length,
    }));
  },
  async createGroup(payload: Record<string, unknown>) {
    const g: Group = {
      id: Math.max(...groups.map((x) => x.id)) + 1,
      name: String(payload.name),
      description: String(payload.description || ''),
      member_ids: [],
    };
    groups = [...groups, g];
    return g;
  },
  async queues(): Promise<Queue[]> {
    await delay();
    return groups.map((g) => {
      const open = tickets.filter(
        (t) => t.assignment_group?.id === g.id && !['resolved', 'closed', 'cancelled'].includes(t.state),
      );
      return {
        id: g.id,
        group_id: g.id,
        name: g.name,
        description: g.description,
        open_count: open.length,
        breached_count: open.filter((t) => t.sla.resolution_breached).length,
        unassigned_count: open.filter((t) => !t.assigned_to).length,
      };
    });
  },
  async savedFilters() {
    return savedFilters;
  },
  async createSavedFilter(name: string, filters: Record<string, string>) {
    const f = { id: Date.now(), name, filters };
    savedFilters = [...savedFilters, f];
    return f;
  },
  async deleteSavedFilter(id: number) {
    savedFilters = savedFilters.filter((f) => f.id !== id);
  },
  async dashboard(): Promise<DashboardSummary> {
    await delay();
    const open = tickets.filter((t) => !['resolved', 'closed', 'cancelled'].includes(t.state));
    const by = (key: (t: Ticket) => string) =>
      open.reduce<Record<string, number>>((acc, t) => {
        acc[key(t)] = (acc[key(t)] ?? 0) + 1;
        return acc;
      }, {});
    const resolved = tickets.filter((t) => t.resolved_at);
    const avg = resolved.length
      ? resolved.reduce(
          (s, t) => s + (new Date(t.resolved_at!).getTime() - new Date(t.created_at).getTime()) / 3600_000,
          0,
        ) / resolved.length
      : 0;
    const trend = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(Date.now() - (13 - i) * 86400_000);
      const day = d.toISOString().slice(0, 10);
      return {
        date: day,
        created: tickets.filter((t) => t.created_at.slice(0, 10) === day).length,
        resolved: tickets.filter((t) => t.resolved_at?.slice(0, 10) === day).length,
      };
    });
    const breached = open.filter((t) => t.sla.resolution_breached).length;
    return {
      open_by_priority: by((t) => String(t.priority)),
      open_by_state: by((t) => t.state),
      open_by_group: groups.map((g) => ({
        name: g.name,
        count: open.filter((t) => t.assignment_group?.id === g.id).length,
      })),
      sla_compliance_percent: open.length
        ? Math.round(((open.length - breached) / open.length) * 1000) / 10
        : 100,
      avg_resolution_hours: Math.round(avg * 10) / 10,
      trend,
      totals: {
        open: open.length,
        breached,
        near_breach: open.filter((t) => t.sla.state === 'near_breach').length,
        unassigned: open.filter((t) => !t.assigned_to).length,
      },
    };
  },
  async kbList(search = '', category = '') {
    await delay();
    return kb.filter(
      (a) =>
        (!search || `${a.title} ${a.body}`.toLowerCase().includes(search.toLowerCase())) &&
        (!category || a.category === category),
    );
  },
  async kbGet(id: number) {
    const a = kb.find((x) => x.id === id);
    if (!a) throw new Error('Article not found');
    a.views += 1;
    return a;
  },
  async kbCreate(payload: Record<string, unknown>) {
    const a: KbArticle = {
      id: Math.max(0, ...kb.map((x) => x.id)) + 1,
      number: `KB${1000 + kb.length + 1}`,
      title: String(payload.title),
      body: String(payload.body || ''),
      category: String(payload.category || 'General'),
      state: (payload.state as KbArticle['state']) || 'draft',
      author: ref(currentUser()),
      views: 0,
      helpful_count: 0,
      flag_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      linked_ticket_ids: [],
    };
    kb = [a, ...kb];
    return a;
  },
  async kbUpdate(id: number, payload: Record<string, unknown>) {
    const a = await this.kbGet(id);
    Object.assign(a, payload, { updated_at: new Date().toISOString() });
    return a;
  },
  async kbDelete(id: number) {
    kb = kb.filter((a) => a.id !== id);
  },
  async kbComments(id: number) {
    return (
      kbComments.get(id) ?? [
        {
          id: 1,
          author: ref(DEMO_USERS[4]),
          body: 'Worked for me — thanks!',
          created_at: new Date(Date.now() - 86400_000).toISOString(),
        },
      ]
    );
  },
  async kbAddComment(id: number, body: string) {
    const c = { id: Date.now(), author: ref(currentUser()), body, created_at: new Date().toISOString() };
    kbComments.set(id, [...(await this.kbComments(id)), c]);
    return c;
  },
  async kbFlag(id: number) {
    const a = await this.kbGet(id);
    a.flag_count = (a.flag_count ?? 0) + 1;
    return a;
  },
  async kbLink(id: number, ticketId: number) {
    const a = await this.kbGet(id);
    a.linked_ticket_ids = [...new Set([...(a.linked_ticket_ids ?? []), ticketId])];
    return a;
  },
  async linkedKb(ticketId: number) {
    return kb.filter((a) => a.linked_ticket_ids?.includes(ticketId));
  },
  async exportCsv(f: TicketFilters): Promise<Blob> {
    const rows = filterTickets(f);
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [
      'number,type,short_description,priority,state,caller,assigned_to,group,created_at',
      ...rows.map((t) =>
        [
          t.number,
          t.type,
          t.short_description,
          t.priority,
          t.state,
          t.caller.name,
          t.assigned_to?.name ?? '',
          t.assignment_group?.name ?? '',
          t.created_at,
        ]
          .map(esc)
          .join(','),
      ),
    ].join('\n');
    return new Blob([csv], { type: 'text/csv' });
  },
  async adminList(resource: string): Promise<AdminRecord[]> {
    await delay();
    if (resource === 'categories') return categories as unknown as AdminRecord[];
    if (resource === 'users') return DEMO_USERS as unknown as AdminRecord[];
    if (resource === 'groups') return groups as unknown as AdminRecord[];
    return adminStore[resource] ?? [];
  },
  async adminCreate(resource: string, payload: Record<string, unknown>) {
    const list = await this.adminList(resource);
    const rec = { ...payload, id: Math.max(0, ...list.map((x) => x.id)) + 1 } as AdminRecord;
    if (resource === 'categories') categories = [...categories, rec as unknown as Category];
    else if (resource === 'users') DEMO_USERS.push(rec as unknown as User);
    else if (resource === 'groups') groups = [...groups, rec as unknown as Group];
    else adminStore[resource] = [...(adminStore[resource] ?? []), rec];
    return rec;
  },
  async adminUpdate(resource: string, id: number, payload: Record<string, unknown>) {
    const list = await this.adminList(resource);
    const rec = list.find((x) => x.id === id);
    if (!rec) throw new Error('Record not found');
    Object.assign(rec, payload);
    return rec;
  },
  async adminDelete(resource: string, id: number) {
    if (resource === 'categories') categories = categories.filter((c) => c.id !== id);
    else if (resource === 'groups') groups = groups.filter((g) => g.id !== id);
    else if (adminStore[resource]) adminStore[resource] = adminStore[resource].filter((x) => x.id !== id);
  },
};
