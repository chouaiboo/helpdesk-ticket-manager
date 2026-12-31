import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import {
  formatDate, priorities, priorityLabels, request, statuses, statusLabels, transitions,
  type Category, type Page, type Priority, type Status, type Summary, type Ticket, type TicketInput,
} from './api'
import './App.css'

const HomeScene = lazy(() => import('./components/HomeScene'))
type View = 'dashboard' | 'tickets' | 'detail' | 'form'
type Envelope<T> = { data: T }
type IconName = 'grid' | 'ticket' | 'plus' | 'arrow' | 'back' | 'clock' | 'layers'

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    ticket: 'M3 7h18v4a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z M13 8v2m0 3v2m0 2v1',
    plus: 'M12 4v16m-8-8h16',
    arrow: 'M5 12h14m-6-6 6 6-6 6',
    back: 'M19 12H5m6-6-6 6 6 6',
    clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2',
    layers: 'M3 8l9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',
  }
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}

function Badge({ status }: { status: Status }) {
  return <span className={'badge badge-' + status}><span className="badge-dot" />{statusLabels[status]}</span>
}

function TicketRows({ tickets, onSelect }: { tickets: Ticket[]; onSelect: (ticket: Ticket) => void }) {
  if (!tickets.length) return <p className="empty">Aucun ticket à afficher pour le moment.</p>
  return <div className="table-wrap"><table>
    <thead><tr><th>Ticket</th><th>Catégorie</th><th>Priorité</th><th>État</th></tr></thead>
    <tbody>{tickets.map(ticket => <tr key={ticket.id}>
      <td><button className="ticket-link" onClick={() => onSelect(ticket)}>
        <span className="ticket-id">ND-{ticket.id}</span><strong>{ticket.title}</strong>
      </button></td>
      <td>{ticket.category?.name || '—'}</td>
      <td><span className={'priority priority-' + ticket.priority}>{priorityLabels[ticket.priority]}</span></td>
      <td><Badge status={ticket.status} /></td>
    </tr>)}</tbody>
  </table></div>
}

function TicketForm({ ticket, categories, onCancel, onSaved }: {
  ticket: Ticket | null; categories: Category[]; onCancel: () => void; onSaved: (ticket: Ticket) => void
}) {
  const [title, setTitle] = useState(ticket?.title || '')
  const [description, setDescription] = useState(ticket?.description || '')
  const [category, setCategory] = useState(ticket?.category_id ? String(ticket.category_id) : '')
  const [priority, setPriority] = useState<Priority>(ticket?.priority || 'normal')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const data: TicketInput = { title: title.trim(), description: description.trim(), category_id: Number(category), priority }
    try {
      const response = await request<Envelope<Ticket>>(ticket ? '/tickets/' + ticket.id : '/tickets', {
        method: ticket ? 'PATCH' : 'POST', body: JSON.stringify(data),
      })
      onSaved(response.data)
    } catch (err) { setError(err instanceof Error ? err.message : 'Enregistrement impossible.') }
    finally { setBusy(false) }
  }
  return <section className="panel form-panel">
    <div className="section-heading"><div><p className="eyebrow">Gestion des tickets</p>
      <h2>{ticket ? 'Modifier le ticket' : 'Nouveau ticket'}</h2></div></div>
    <form onSubmit={submit} className="ticket-form">
      <label>Titre <input value={title} onChange={e => setTitle(e.target.value)} required maxLength={200} placeholder="Résumer la demande" /></label>
      <label>Description <textarea value={description} onChange={e => setDescription(e.target.value)} required maxLength={10000} rows={5} placeholder="Décrire la demande" /></label>
      <div className="form-grid">
        <label>Catégorie <select value={category} onChange={e => setCategory(e.target.value)} required>
          <option value="">Sélectionner une catégorie</option>
          {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label>Priorité <select value={priority} onChange={e => setPriority(e.target.value as Priority)}>
          {priorities.map(item => <option key={item} value={item}>{priorityLabels[item]}</option>)}
        </select></label>
      </div>
      {!categories.length && <p className="hint">Aucune catégorie disponible. Initialisez les données fictives du backend.</p>}
      {error && <p role="alert" className="alert">{error}</p>}
      <div className="actions"><button className="button primary" disabled={busy || !categories.length} type="submit">
        {busy ? 'Enregistrement…' : 'Enregistrer'}</button>
        <button className="button secondary" type="button" onClick={onCancel}>Annuler</button></div>
    </form>
  </section>
}

export default function App() {
  const [view, setView] = useState<View>('dashboard')
  const [selected, setSelected] = useState<Ticket | null>(null)
  const [editing, setEditing] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<Status | ''>('')
  const [priority, setPriority] = useState<Priority | ''>('')
  const [list, setList] = useState<Page<Ticket> | null>(null)
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([request<Envelope<Category[]>>('/categories'), request<Envelope<Summary>>('/summary')])
      .then(([cats, totals]) => { if (active) { setCategories(cats.data); setSummary(totals.data) } })
      .catch(() => { if (active) setError('Connexion au service impossible. Vérifiez le backend puis réessayez.') })
    return () => { active = false }
  }, [revision])

  useEffect(() => {
    if (view !== 'dashboard' && view !== 'tickets') return
    let active = true
    const params = new URLSearchParams({ page: String(view === 'dashboard' ? 1 : page), per_page: view === 'dashboard' ? '5' : '20' })
    if (view === 'tickets' && status) params.set('status', status)
    if (view === 'tickets' && priority) params.set('priority', priority)
    request<Page<Ticket>>('/tickets?' + params.toString())
      .then(result => { if (active) setList(result) })
      .catch(() => { if (active) setError('Impossible de charger les tickets.') })
    return () => { active = false }
  }, [view, page, status, priority, revision])

  function navigate(next: View) {
    setError('')
    setView(next)
    if (next !== view && (next === 'tickets' || next === 'dashboard')) setList(null)
  }
  function openTicket(ticket: Ticket) { setSelected(ticket); navigate('detail') }
  function newTicket() { setEditing(false); setSelected(null); navigate('form') }
  function saved(ticket: Ticket) { setSelected(ticket); setRevision(n => n + 1); navigate('detail') }
  async function transition(next: Status) {
    if (!selected) return
    setBusy(true); setError('')
    try {
      const result = await request<Envelope<Ticket>>('/tickets/' + selected.id + '/transition', {
        method: 'POST', body: JSON.stringify({ status: next }),
      })
      saved(result.data)
    } catch (err) { setError(err instanceof Error ? err.message : 'Transition impossible.') }
    finally { setBusy(false) }
  }
  const title = view === 'dashboard' ? 'Vue d’ensemble' : view === 'tickets' ? 'Tickets' : view === 'detail' ? 'Détail du ticket' : 'Saisie du ticket'

  return <div className="app-shell">
    <a className="skip-link" href="#main">Aller au contenu</a>
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Icon name="layers" /></div>
        <div><strong>NorthDesk</strong><span>Gestion des services</span></div></div>
      <nav aria-label="Navigation principale">
        <p className="nav-label">Espace de travail</p>
        <button className={'nav-item ' + (view === 'dashboard' ? 'active' : '')} aria-current={view === 'dashboard' ? 'page' : undefined}
          onClick={() => navigate('dashboard')}><Icon name="grid" /> Vue d’ensemble</button>
        <button className={'nav-item ' + (view !== 'dashboard' ? 'active' : '')} aria-current={view === 'tickets' ? 'page' : undefined}
          onClick={() => { setPage(1); navigate('tickets') }}><Icon name="ticket" /> Tickets</button>
      </nav>
      <div className="sidebar-footer"><span className="live-dot" /> NorthDesk ITSM</div>
    </aside>
    <main id="main" className="main-content">
      <header className="page-header">
        <div><p className="eyebrow">Espace de travail</p><h1>{title}</h1></div>
        {(view === 'dashboard' || view === 'tickets') && <button className="button primary" onClick={newTicket}><Icon name="plus" /> Nouveau ticket</button>}
      </header>
      {error && <div role="alert" className="alert error-bar">{error}
        <button className="text-button" onClick={() => { setError(''); setRevision(n => n + 1) }}>Réessayer</button></div>}
      {view === 'dashboard' && <>
        <section className="hero">
          <div><p className="eyebrow">Centre de services</p><h2>Suivez vos demandes au même endroit</h2>
            <p>Consultez l’activité et retrouvez les tickets à traiter.</p>
            <button className="button light" onClick={() => { setPage(1); navigate('tickets') }}>Voir les tickets <Icon name="arrow" /></button></div>
          <Suspense fallback={<div className="home-scene" />}><HomeScene /></Suspense>
        </section>
        <section aria-label="Indicateurs des tickets" className="metrics">
          {statuses.map(item => <article className="metric" key={item}>
            <span className={'metric-accent accent-' + item} /><p>{statusLabels[item]}</p>
            <strong>{summary ? summary[item] : '—'}</strong>
          </article>)}
        </section>
        <section className="panel"><div className="section-heading"><div><p className="eyebrow">Activité</p><h2>Tickets récents</h2></div>
          <button className="text-button" onClick={() => { setPage(1); navigate('tickets') }}>Tout voir <Icon name="arrow" /></button></div>
          {list ? <TicketRows tickets={list.data} onSelect={openTicket} /> : <p className="empty">Chargement des tickets…</p>}
        </section>
      </>}
      {view === 'tickets' && <section className="panel">
        <div className="section-heading"><div><p className="eyebrow">File de travail</p><h2>Liste des tickets</h2></div></div>
        <div className="filters">
          <label>État <select value={status} onChange={e => { setStatus(e.target.value as Status | ''); setPage(1); setList(null) }}>
            <option value="">Tous les états</option>{statuses.map(item => <option key={item} value={item}>{statusLabels[item]}</option>)}
          </select></label>
          <label>Priorité <select value={priority} onChange={e => { setPriority(e.target.value as Priority | ''); setPage(1); setList(null) }}>
            <option value="">Toutes les priorités</option>{priorities.map(item => <option key={item} value={item}>{priorityLabels[item]}</option>)}
          </select></label>
        </div>
        {list ? <><TicketRows tickets={list.data} onSelect={openTicket} />
          <div className="pagination"><span>Page {list.meta.current_page} sur {list.meta.last_page} · {list.meta.total} tickets</span>
            <button className="button secondary" disabled={page <= 1} onClick={() => { setPage(n => n - 1); setList(null) }}>Précédent</button>
            <button className="button secondary" disabled={page >= list.meta.last_page} onClick={() => { setPage(n => n + 1); setList(null) }}>Suivant</button>
          </div></> : <p className="empty">Chargement des tickets…</p>}
      </section>}
      {view === 'form' && <TicketForm key={editing ? selected?.id : 'new'} ticket={editing ? selected : null}
        categories={categories} onSaved={saved} onCancel={() => navigate(editing ? 'detail' : 'tickets')} />}
      {view === 'detail' && selected && <section className="panel detail-panel">
        <button className="text-button" onClick={() => navigate('tickets')}><Icon name="back" /> Retour aux tickets</button>
        <div className="detail-title"><div><p className="eyebrow">ND-{selected.id}</p><h2>{selected.title}</h2></div><Badge status={selected.status} /></div>
        <p className="description">{selected.description}</p>
        <dl className="detail-grid"><div><dt>Catégorie</dt><dd>{selected.category?.name || '—'}</dd></div>
          <div><dt>Priorité</dt><dd>{priorityLabels[selected.priority]}</dd></div>
          <div><dt>Échéance</dt><dd>{formatDate(selected.due_at)}</dd></div>
          <div><dt>Création</dt><dd>{formatDate(selected.created_at)}</dd></div></dl>
        <div className="actions">{selected.status !== 'closed' && <button className="button secondary" onClick={() => { setEditing(true); navigate('form') }}>Modifier</button>}
          {transitions[selected.status].map(next => <button key={next} className="button primary" disabled={busy} onClick={() => transition(next)}>
            Passer à « {statusLabels[next]} »</button>)}</div>
      </section>}
    </main>
  </div>
}


