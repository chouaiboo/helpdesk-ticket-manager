import { Link, useNavigate, useOutletContext } from 'react-router'
import { api } from '../api'
import TicketForm from '../components/TicketForm'

export default function NouveauTicket() {
  const navigate = useNavigate()
  const actualiserListe = useOutletContext()

  async function creer(body) {
    const ticket = await api('/tickets', { method: 'POST', body })
    actualiserListe()
    navigate(`/tickets/${ticket.id}`)
  }

  return (
    <>
      <Link className="retour" to="/tickets">
        Retour aux tickets
      </Link>
      <h1>Nouveau ticket</h1>
      <TicketForm bouton="Créer le ticket" onEnvoyer={creer} />
    </>
  )
}
