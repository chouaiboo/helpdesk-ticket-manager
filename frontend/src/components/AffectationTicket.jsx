import { api } from '../api'
import { ROLES, useAuth } from '../auth'
import { useAction } from '../useAction'
import { useApi } from '../useApi'
import Champ from './Champ'

/** Choix du technicien et escalade vers un N2. */
export default function AffectationTicket({ ticket, onChange }) {
  const { user } = useAuth()
  const { actions } = ticket
  const { data: techniciens } = useApi(actions.assigner ? '/techniciens' : null)
  const { lancer, erreur, envoi } = useAction()

  if (!actions.assigner || !techniciens) return null

  const envoyer = (chemin, method, body) =>
    lancer(async () => {
      await api(`/tickets/${ticket.id}${chemin}`, { method, body })
      onChange()
    })

  // Un N1 n'assigne qu'à un N1. Le technicien actuel reste visible dans la liste.
  const assignables = techniciens.filter((t) => user.role !== 'n1' || t.role === 'n1' || t.id === ticket.technicien?.id)

  return (
    <section>
      <Champ
        as="select"
        label="Assigné à"
        disabled={envoi}
        value={ticket.technicien?.id ?? ''}
        onChange={(event) =>
          envoyer('/assignation', 'PUT', { technicien_id: event.target.value ? Number(event.target.value) : null })
        }
        erreur={erreur}
      >
        <option value="">Personne</option>
        {assignables.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name} ({ROLES[t.role]})
          </option>
        ))}
      </Champ>

      {actions.escalader && (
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
              {techniciens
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
    </section>
  )
}
