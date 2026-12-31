import { useNavigate } from 'react-router'
import { api } from '../api'
import TicketForm from '../components/TicketForm'

export default function NouveauTicket() {
  const navigate = useNavigate()

  async function creer(body) {
    const ticket = await api('/tickets', { method: 'POST', body })
    navigate(`/tickets/${ticket.id}`)
  }

  return (
    <>
      <h1>Nouveau ticket</h1>
      <TicketForm bouton="Créer le ticket" onEnvoyer={creer} />
    </>
  )
}
