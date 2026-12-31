import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from './App'

vi.mock('./components/HomeScene', () => ({ default: () => <div data-testid="scene" /> }))

const category = { id: 1, name: 'Postes de travail' }
const ticket = {
  id: 7, title: 'Écran de démonstration', description: 'Exemple fictif',
  status: 'open', priority: 'normal', category_id: 1, category,
  due_at: null, created_at: '2026-01-01T12:00:00Z', updated_at: '2026-01-01T12:00:00Z',
}
const page = { data: [ticket], meta: { current_page: 1, last_page: 1, total: 1 } }

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
    let data: unknown = page
    if (url === '/api/categories') data = { data: [category] }
    else if (url === '/api/summary') data = { data: { open: 1, in_progress: 0, waiting: 0, resolved: 0, closed: 0, total: 1 } }
    else if (options?.method === 'POST') data = { data: ticket }
    return { ok: true, json: async () => data } as Response
  }))
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('NorthDesk', () => {
  it('affiche le tableau de bord et ouvre un ticket', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Vue d’ensemble' })).toBeTruthy()
    fireEvent.click(await screen.findByRole('button', { name: /Écran de démonstration/ }))
    expect(screen.getByRole('heading', { name: 'Détail du ticket' })).toBeTruthy()
    expect(screen.getByText('Exemple fictif')).toBeTruthy()
  })
  it('filtre la liste et conserve son affichage lors d’une nouvelle sélection', async () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Voir les tickets' }))
    await screen.findByRole('button', { name: /Écran de démonstration/ })
    fireEvent.change(screen.getByLabelText('État'), { target: { value: 'open' } })
    await screen.findByRole('button', { name: /Écran de démonstration/ })
    fireEvent.click(screen.getByRole('button', { name: 'Tickets' }))
    expect(screen.getByRole('button', { name: /Écran de démonstration/ })).toBeTruthy()
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('status=open'), expect.anything())
  })
  it('enregistre une demande fictive', async () => {
    render(<App />)
    await screen.findByRole('button', { name: /Écran de démonstration/ })
    fireEvent.click(screen.getByRole('button', { name: 'Nouveau ticket' }))
    fireEvent.change(screen.getByLabelText('Titre'), { target: { value: 'Demande fictive' } })
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Exemple' } })
    fireEvent.change(screen.getByLabelText('Catégorie'), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/tickets', expect.objectContaining({
      method: 'POST', body: JSON.stringify({ title: 'Demande fictive', description: 'Exemple', category_id: 1, priority: 'normal' }),
    })))
    expect(await screen.findByRole('heading', { name: 'Détail du ticket' })).toBeTruthy()
  })
})


