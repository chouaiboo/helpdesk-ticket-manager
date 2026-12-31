import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router'
import { api } from '../api'
import Chargement from '../components/Chargement'
import TicketForm from '../components/TicketForm'
import { useApi } from '../useApi'

export default function PageModifierTicket() {
  const { id } = useParams()
  return <ModifierTicket key={id} id={id} />
}

function ModifierTicket({ id }) {
  const { search } = useLocation()
  const actualiserListe = useOutletContext()
  const navigate = useNavigate()
  const { data: ticket, erreur, recharger } = useApi(`/tickets/${id}`)

  if (!ticket) return <Chargement erreur={erreur} onReessayer={recharger} />

  async function modifier(body) {
    await api(`/tickets/${id}`, { method: 'PUT', body })
    actualiserListe()
    navigate({ pathname: `/tickets/${id}`, search })
  }

  return (
    <>
      <Link className="retour-ticket" to={{ pathname: `/tickets/${id}`, search }}>
        Retour au ticket
      </Link>
      <h1>Modifier le ticket n° {ticket.id}</h1>
      {ticket.actions.modifier ? (
        <TicketForm ticket={ticket} bouton="Enregistrer" onEnvoyer={modifier} />
      ) : (
        <p>Ce ticket ne peut plus être modifié.</p>
      )}
    </>
  )
}
