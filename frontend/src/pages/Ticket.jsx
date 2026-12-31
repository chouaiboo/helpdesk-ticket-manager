import { useState } from 'react'
import { Link, useLocation, useOutletContext, useParams } from 'react-router'
import ActionsTicket from '../components/ActionsTicket'
import AffectationTicket from '../components/AffectationTicket'
import ArticleTicket from '../components/ArticleTicket'
import Chargement from '../components/Chargement'
import Commentaires from '../components/Commentaires'
import { Parcours, Priorite, Sla } from '../components/Etiquettes'
import { dateHeure } from '../tickets'
import { useApi } from '../useApi'

const Info = ({ nom, children }) => (
  <div>
    <dt>{nom}</dt>
    <dd>{children}</dd>
  </div>
)

/** key : un message en cours d'écriture ne passe jamais d'un ticket à l'autre. */
export default function PageTicket() {
  const { id } = useParams()
  return <Ticket key={id} id={id} />
}

function Ticket({ id }) {
  const { search } = useLocation()
  const actualiserListe = useOutletContext()
  const { data: ticket, erreur, recharger } = useApi(`/tickets/${id}`)
  // Change après une action : les échanges se rechargent (l'escalade ajoute une note)
  const [version, setVersion] = useState(0)

  if (!ticket) {
    return (
      <>
        <Link className="retour" to={{ pathname: '/tickets', search }}>
          Retour aux tickets
        </Link>
        <Chargement erreur={erreur} onReessayer={recharger} />
      </>
    )
  }

  const apresAction = () => {
    recharger()
    actualiserListe()
    setVersion((v) => v + 1)
  }

  return (
    <>
      <Link className="retour" to={{ pathname: '/tickets', search }}>
        Retour aux tickets
      </Link>
      <header className="billet">
        <div className="souche">
          <span>n° {ticket.id}</span>
          <Priorite priorite={ticket.priorite} />
        </div>
        <div className="billet-corps">
          <h1>{ticket.titre}</h1>
          <Parcours statut={ticket.statut} />
        </div>
      </header>
      <ActionsTicket ticket={ticket} onChange={apresAction} onSupprime={actualiserListe} />

      <div className="detail">
        <div>
          <h2>Description</h2>
          <p className="description">{ticket.description}</p>
          <Commentaires
            signal={version}
            ticket={ticket}
            onEnvoye={() => {
              recharger()
              actualiserListe()
            }}
          />
        </div>
        <aside>
          <AffectationTicket ticket={ticket} onChange={apresAction} />
          <ArticleTicket ticket={ticket} onChange={recharger} />
          <dl>
            <Info nom="Délai SLA">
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
