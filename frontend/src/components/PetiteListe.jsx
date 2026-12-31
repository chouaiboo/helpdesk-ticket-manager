import { Link } from 'react-router'
import { useApi } from '../useApi'
import { Priorite, Sla } from './Etiquettes'

/** Quelques tickets à traiter, avec un lien vers la liste complète. */
export default function PetiteListe({ titre, filtre, vide }) {
  const { data, erreur } = useApi(`/tickets?${filtre}`)
  const tickets = data?.data.slice(0, 4) ?? []

  return (
    <section>
      <h2>{titre}</h2>
      {erreur ? (
        <p className="doux">{erreur.message}</p>
      ) : data && tickets.length === 0 ? (
        <p className="doux">{vide}</p>
      ) : (
        <ul>
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <Link to={`/tickets/${ticket.id}?${filtre}`}>
                <strong>{ticket.titre}</strong>
                <span>
                  <Priorite priorite={ticket.priorite} />
                  <Sla ticket={ticket} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data?.meta.total > tickets.length && <Link to={`/tickets?${filtre}`}>Voir les {data.meta.total} tickets</Link>}
    </section>
  )
}
