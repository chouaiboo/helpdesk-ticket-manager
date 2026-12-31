import { Link } from 'react-router'
import { useAuth } from '../auth'
import { dateHeure } from '../tickets'
import { Initiales, Priorite, Sla, Statut } from './Etiquettes'

export default function ListeTickets({ tickets }) {
  const { user } = useAuth()
  return (
    <table className="tickets">
      <thead>
        <tr>
          <th>Priorité</th>
          <th>Ticket</th>
          <th>Statut</th>
          <th>Technicien</th>
          <th>Délai SLA</th>
        </tr>
      </thead>
      <tbody>
        {tickets.map((ticket) => (
          <tr key={ticket.id}>
            <td>
              <Priorite priorite={ticket.priorite} />
            </td>
            <td className="ticket-titre">
              <Link to={`/tickets/${ticket.id}`}>{ticket.titre}</Link>
              <small>
                n° {ticket.id}, {ticket.categorie.nom}
                {user.role !== 'demandeur' && `, ${ticket.demandeur.name}`}, {dateHeure(ticket.cree_le)}
              </small>
            </td>
            <td>
              <Statut statut={ticket.statut} />
            </td>
            <td>
              {ticket.technicien ? (
                <span className="personne">
                  <Initiales nom={ticket.technicien.name} />
                  {ticket.technicien.name}
                </span>
              ) : (
                <span className="doux">Non assigné</span>
              )}
            </td>
            <td>
              <Sla ticket={ticket} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
