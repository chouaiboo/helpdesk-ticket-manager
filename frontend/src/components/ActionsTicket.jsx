import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api'
import { ROLES, useAuth } from '../auth'
import { libelleAction } from '../tickets'
import { useApi } from '../useApi'
import Champ from './Champ'

/** Boutons du ticket. L'API dit dans ticket.actions ce que l'utilisateur peut faire. */
export default function ActionsTicket({ ticket, onChange }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { actions } = ticket
  const techniciens = useApi(actions.assigner || actions.escalader ? '/techniciens' : null)
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  async function lancer(action) {
    setErreur(null)
    setEnvoi(true)
    try {
      await action()
    } catch (e) {
      setErreur(Object.values(e.champs ?? {})[0] ?? e.message)
    } finally {
      setEnvoi(false)
    }
  }

  const envoyer = (chemin, method, body) =>
    lancer(async () => {
      await api(`/tickets/${ticket.id}${chemin}`, { method, body })
      onChange()
    })

  const supprimer = () => {
    if (!window.confirm(`Supprimer le ticket n° ${ticket.id} et ses messages ? Cette action est définitive.`)) return
    lancer(async () => {
      await api(`/tickets/${ticket.id}`, { method: 'DELETE' })
      navigate('/tickets')
    })
  }

  const liste = techniciens.data ?? []
  // Un N1 n'assigne qu'à un N1. Le technicien actuel reste visible dans la liste.
  const assignables = liste.filter((t) => user.role !== 'n1' || t.role === 'n1' || t.id === ticket.technicien?.id)

  return (
    <div className="actions">
      {erreur && (
        <p className="alerte" role="alert">
          {erreur}
        </p>
      )}

      {actions.statuts.length > 0 && (
        <div className="boutons">
          {actions.statuts.map((vers, i) => (
            <button
              key={vers}
              className={i === actions.statuts.length - 1 ? undefined : 'secondaire'}
              disabled={envoi}
              onClick={() => envoyer('/statut', 'PUT', { statut: vers })}
            >
              {libelleAction(ticket.statut, vers)}
            </button>
          ))}
        </div>
      )}

      {actions.assigner && techniciens.data && (
        <Champ
          as="select"
          label="Assigné à"
          disabled={envoi}
          value={ticket.technicien?.id ?? ''}
          onChange={(event) =>
            envoyer('/assignation', 'PUT', { technicien_id: event.target.value ? Number(event.target.value) : null })
          }
        >
          <option value="">Personne</option>
          {assignables.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({ROLES[t.role]})
            </option>
          ))}
        </Champ>
      )}

      {actions.escalader && techniciens.data && (
        <details>
          <summary>Escalader vers un N2</summary>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const donnees = Object.fromEntries(new FormData(event.currentTarget))
              envoyer('/escalade', 'POST', { note: donnees.note, technicien_id: Number(donnees.technicien_id) })
            }}
          >
            <Champ as="select" label="Technicien N2" name="technicien_id" required defaultValue="">
              <option value="" disabled>
                Choisir…
              </option>
              {liste
                .filter((t) => t.role === 'n2')
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </Champ>
            <Champ as="textarea" label="Diagnostic déjà fait (note interne)" name="note" rows={3} required maxLength={5000} />
            <button disabled={envoi}>Escalader</button>
          </form>
        </details>
      )}

      {(actions.modifier || actions.supprimer) && (
        <div className="boutons">
          {actions.modifier && <Link to={`/tickets/${ticket.id}/modifier`}>Modifier</Link>}
          {actions.supprimer && (
            <button className="danger" disabled={envoi} onClick={supprimer}>
              Supprimer
            </button>
          )}
        </div>
      )}
    </div>
  )
}
