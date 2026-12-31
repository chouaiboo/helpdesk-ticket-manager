import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api'
import Chargement from '../components/Chargement'
import TicketForm from '../components/TicketForm'
import { useApi } from '../useApi'

export default function ModifierTicket() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: ticket, erreur, recharger } = useApi(`/tickets/${id}`)

  if (!ticket) return <Chargement erreur={erreur} onReessayer={recharger} />

  async function modifier(body) {
    await api(`/tickets/${id}`, { method: 'PUT', body })
    navigate(`/tickets/${id}`)
  }

  return (
    <>
      <Link to={`/tickets/${id}`}>Retour au ticket</Link>
      <h1>Modifier le ticket n° {ticket.id}</h1>
      {ticket.actions.modifier ? (
        <TicketForm ticket={ticket} bouton="Enregistrer" onEnvoyer={modifier} />
      ) : (
        <p>Ce ticket ne peut plus être modifié.</p>
      )}
    </>
  )
}
