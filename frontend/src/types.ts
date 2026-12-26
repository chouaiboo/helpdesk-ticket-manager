export type Role = 'end_user' | 'agent' | 'team_lead' | 'admin';
export type TicketType = 'incident' | 'service_request' | 'problem' | 'change';
export type TicketState =
  'new' | 'assigned' | 'in_progress' | 'on_hold' | 'resolved' | 'closed' | 'cancelled';
export interface UserRef {
  id: number;
  name: string;
  email: string;
  role?: Role;
}
export interface User extends UserRef {
  role: Role;
  active?: boolean;
  group_ids?: number[];
}
export interface Group {
  id: number;
  name: string;
  description?: string;
  member_ids?: number[];
  members?: UserRef[];
  open_count?: number;
}
export interface Sla {
  response_due_at: string | null;
  resolution_due_at: string | null;
  response_breached: boolean;
  resolution_breached: boolean;
  paused: boolean;
  state: 'ok' | 'near_breach' | 'breached' | 'paused' | 'met' | string;
  response_state?: string;
  resolution_state?: string;
  first_response_at?: string | null;
}
export interface Ticket {
  id: number;
  number: string;
  type: TicketType;
  short_description: string;
  description: string;
  category: string;
  subcategory: string;
  impact: number;
  urgency: number;
  priority: number;
  state: TicketState;
  channel: string;
  caller: UserRef;
  assigned_to: UserRef | null;
  assignment_group: { id: number; name: string } | null;
  sla: Sla;
  resolved_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  activity_count: number;
}
export interface TicketList {
  data: Ticket[];
  meta: { current_page: number; last_page: number; total: number; per_page?: number };
}
export interface Activity {
  id: number;
  ticket_id: number;
  author: UserRef;
  body: string;
  visibility: 'internal' | 'customer';
  kind?: string;
  created_at: string;
}
export interface Attachment {
  id: number;
  name: string;
  size: number;
  mime?: string;
  url?: string;
  created_at: string;
  uploaded_by?: UserRef;
}
export interface AuditEntry {
  id: number;
  field: string;
  old_value: string | null;
  new_value: string | null;
  actor: UserRef;
  created_at: string;
}
export interface Queue {
  id: number;
  group_id: number;
  name: string;
  description?: string;
  open_count: number;
  breached_count: number;
  unassigned_count: number;
}
export interface SavedFilter {
  id: number;
  name: string;
  filters: Record<string, string>;
  created_at?: string;
}
export interface DashboardSummary {
  open_by_priority: Record<string, number>;
  open_by_state: Record<string, number>;
  open_by_group: { name: string; count: number }[];
  sla_compliance_percent: number;
  avg_resolution_hours: number;
  trend: { date: string; created: number; resolved: number }[];
  totals: { open: number; breached: number; near_breach: number; unassigned: number };
}
export type KbState = 'draft' | 'in_review' | 'published';
export interface KbArticle {
  id: number;
  number?: string;
  title: string;
  body: string;
  category: string;
  state: KbState;
  author: UserRef;
  views: number;
  helpful_count?: number;
  flag_count?: number;
  created_at: string;
  updated_at: string;
  linked_ticket_ids?: number[];
}
export interface KbComment {
  id: number;
  author: UserRef;
  body: string;
  created_at: string;
}
export interface Category {
  id: number;
  name: string;
  subcategories?: string[];
  description?: string;
}
export type AdminRecord = Record<string, unknown> & { id: number };
export interface TicketFilters {
  search?: string;
  type?: string;
  state?: string;
  priority?: string;
  group_id?: string;
  assigned_to?: string;
  scope?: string;
  page?: number;
  per_page?: number;
}
export const TYPE_LABELS: Record<TicketType, string> = {
  incident: 'Incident',
  service_request: 'Service Request',
  problem: 'Problem',
  change: 'Change',
};
export const STATE_LABELS: Record<TicketState, string> = {
  new: 'New',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  on_hold: 'On Hold',
  resolved: 'Resolved',
  closed: 'Closed',
  cancelled: 'Cancelled',
};
export const TRANSITIONS: Record<TicketState, TicketState[]> = {
  new: ['assigned', 'in_progress', 'cancelled'],
  assigned: ['in_progress', 'on_hold', 'cancelled'],
  in_progress: ['on_hold', 'resolved', 'cancelled'],
  on_hold: ['in_progress', 'resolved', 'cancelled'],
  resolved: ['closed', 'in_progress'],
  closed: [],
  cancelled: [],
};
// Impact (1=high..3=low) x Urgency (1=high..3=low) -> Priority 1..5
export function priorityFromMatrix(impact: number, urgency: number): number {
  const m: Record<string, number> = {
    '1,1': 1,
    '1,2': 2,
    '1,3': 3,
    '2,1': 2,
    '2,2': 3,
    '2,3': 4,
    '3,1': 3,
    '3,2': 4,
    '3,3': 5,
  };
  return m[`${impact},${urgency}`] ?? 3;
}
export const CATEGORIES: Record<string, string[]> = {
  Hardware: ['Laptop', 'Printer', 'Phone', 'Peripheral'],
  Software: ['Application', 'Operating System', 'Licensing', 'Email'],
  Network: ['VPN', 'Wi-Fi', 'LAN', 'Internet'],
  Access: ['Account', 'Password', 'Permissions', 'MFA'],
  Workplace: ['Desk setup', 'Meeting room', 'Facilities'],
};
