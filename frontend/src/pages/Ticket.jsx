import { useState } from 'react'
import { Link, useParams } from 'react-router'
import ActionsTicket from '../components/ActionsTicket'
import ArticleTicket from '../components/ArticleTicket'
import Chargement from '../components/Chargement'
import Commentaires from '../components/Commentaires'
import { Priorite, Sla, Statut } from '../components/Etiquettes'
import { dateHeure } from '../tickets'
import { useApi } from '../useApi'

const Info = ({ nom, children }) => (
  <div>
    <dt>{nom}</dt>
    <dd>{children}</dd>
  </div>
)

export default function Ticket() {
  const { id } = useParams()
  const { data: ticket, erreur, recharger } = useApi(`/tickets/${id}`)
  // Change après une action : les échanges se rechargent (l'escalade ajoute une note)
  const [version, setVersion] = useState(0)

  if (!ticket) {
    return (
      <>
        <Link to="/tickets">Retour aux tickets</Link>
        <Chargement erreur={erreur} onReessayer={recharger} />
      </>
    )
  }

  return (
    <>
      <Link to="/tickets">Retour aux tickets</Link>
      <h1>
        {ticket.titre} <span className="doux">n° {ticket.id}</span>
      </h1>
      <div className="detail">
        <div>
          <p className="description">{ticket.description}</p>
          <Commentaires signal={version} ticket={ticket} onEnvoye={recharger} />
        </div>
        <aside>
          <ActionsTicket
            ticket={ticket}
            onChange={() => {
              recharger()
              setVersion((v) => v + 1)
            }}
          />
          <ArticleTicket ticket={ticket} onChange={recharger} />
          <dl>
            <Info nom="Statut">
              <Statut statut={ticket.statut} />
            </Info>
            <Info nom="Priorité">
              <Priorite priorite={ticket.priorite} />
            </Info>
            <Info nom="SLA">
              <Sla ticket={ticket} />
            </Info>
            <Info nom="Échéance">{dateHeure(ticket.sla_echeance)}</Info>
            <Info nom="Catégorie">{ticket.categorie.nom}</Info>
            <Info nom="Demandeur">{ticket.demandeur.name}</Info>
            <Info nom="Technicien">{ticket.technicien?.name ?? 'Non assigné'}</Info>
            <Info nom="Créé le">{dateHeure(ticket.cree_le)}</Info>
            {ticket.resolu_le && <Info nom="Résolu le">{dateHeure(ticket.resolu_le)}</Info>}
          </dl>
        </aside>
      </div>
    </>
  )
}
