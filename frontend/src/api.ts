export const statuses = ['open', 'in_progress', 'waiting', 'resolved', 'closed'] as const
export const priorities = ['low', 'normal', 'high', 'urgent'] as const
export type Status = typeof statuses[number]
export type Priority = typeof priorities[number]
export type Category = { id: number; name: string }
export type Ticket = {
  id: number
  title: string
  description: string
  status: Status
  priority: Priority
  category_id: number
  category: Category
  due_at: string | null
  created_at: string
  updated_at: string
}
export type TicketInput = { title: string; description: string; category_id: number; priority: Priority }
export type Page<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number } }
export type Summary = Record<Status | 'total', number>

export const statusLabels: Record<Status, string> = {
  open: 'Ouvert', in_progress: 'En cours', waiting: 'En attente', resolved: 'Résolu', closed: 'Fermé',
}
export const priorityLabels: Record<Priority, string> = {
  low: 'Basse', normal: 'Normale', high: 'Haute', urgent: 'Urgente',
}
export const transitions: Record<Status, Status[]> = {
  open: ['in_progress'], in_progress: ['waiting', 'resolved'], waiting: ['in_progress'], resolved: ['in_progress', 'closed'], closed: [],
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch('/api' + path, {
    ...options,
    headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { message?: string; errors?: Record<string, string[]> }
    const details = Object.values(body.errors || {}).flat().join(' ')
    throw new Error(details || body.message || 'La requête a échoué.')
  }
  return response.json() as Promise<T>
}
export function formatDate(value: string | null): string {
  if (!value) return 'Sans échéance'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Date inconnue' : new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(date)
}

