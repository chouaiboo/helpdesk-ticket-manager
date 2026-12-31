import { Link, useLocation, useNavigate } from 'react-router'
import { api } from '../api'
import { libelleAction } from '../tickets'
import { useAction } from '../useAction'

/** Boutons en haut du ticket. L'API dit dans ticket.actions ce que l'utilisateur peut faire. */
export default function ActionsTicket({ ticket, onChange, onSupprime }) {
  const navigate = useNavigate()
  const { search } = useLocation()
  const { actions } = ticket
  const { lancer, erreur, envoi } = useAction()

  const changerStatut = (statut) =>
    lancer(async () => {
      await api(`/tickets/${ticket.id}/statut`, { method: 'PUT', body: { statut } })
      onChange()
    })

  const supprimer = () => {
    if (!window.confirm(`Supprimer le ticket n° ${ticket.id} et ses messages ? Cette action est définitive.`)) return
    lancer(async () => {
      await api(`/tickets/${ticket.id}`, { method: 'DELETE' })
      onSupprime()
      navigate({ pathname: '/tickets', search })
    })
  }

  return (
    <div className="actions">
      <div className="boutons">
        {/* L'action principale d'abord */}
        {[...actions.statuts].reverse().map((vers, i) => (
          <button key={vers} className={i ? 'secondaire' : undefined} disabled={envoi} onClick={() => changerStatut(vers)}>
            {libelleAction(ticket.statut, vers)}
          </button>
        ))}
        {actions.modifier && (
          <Link className="bouton secondaire" to={{ pathname: `/tickets/${ticket.id}/modifier`, search }}>
            Modifier
          </Link>
        )}
        {actions.supprimer && (
          <button className="danger" disabled={envoi} onClick={supprimer}>
            Supprimer
          </button>
        )}
      </div>
      {erreur && (
        <p className="alerte" role="alert">
          {erreur}
        </p>
      )}
    </div>
  )
}
