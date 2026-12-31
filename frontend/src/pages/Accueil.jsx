import { Link } from 'react-router'
import { useAuth } from '../auth'
import Barres from '../components/Barres'
import Chargement from '../components/Chargement'
import ListeTickets from '../components/ListeTickets'
import PetiteListe from '../components/PetiteListe'
import { PRIORITES, STATUTS } from '../tickets'
import { useApi } from '../useApi'

const enLignes = (nombres, labels, filtre) =>
  Object.entries(labels).map(([cle, label]) => ({
    cle,
    label,
    nombre: nombres[cle],
    lien: `/tickets?${filtre}=${cle}`,
  }))

/** Ce que chaque rôle doit faire maintenant. */
function listesPour(user) {
  if (user.role === 'demandeur') {
    return [
      { titre: 'En attente de votre réponse', filtre: 'statut=en_attente', vide: 'Aucun technicien n’attend votre réponse.' },
      { titre: 'Résolus, à confirmer', filtre: 'statut=resolu', vide: 'Aucune résolution à confirmer.' },
    ]
  }
  return [
    { titre: 'À prendre en charge', filtre: 'statut=nouveau&technicien_id=aucun', vide: 'Tous les nouveaux tickets ont un technicien.' },
    user.role === 'admin'
      ? { titre: 'Derniers tickets', filtre: '', vide: 'Aucun ticket pour le moment.' }
      : { titre: 'Vos tickets en cours', filtre: `statut=en_cours&technicien_id=${user.id}`, vide: 'Vous n’avez aucun ticket en cours.' },
  ]
}

export default function Accueil() {
  const { user } = useAuth()
  const { data: stats, erreur, recharger } = useApi('/statistiques')
  const retards = useApi('/tickets?en_retard=1')
  const estDemandeur = user.role === 'demandeur'

  if (!stats) return <Chargement erreur={erreur} onReessayer={recharger} />

  return (
    <>
      <div className="titre-page">
        <h1>Tableau de bord</h1>
        {estDemandeur && (
          <Link className="bouton" to="/tickets/nouveau">
            Nouveau ticket
          </Link>
        )}
      </div>

      <dl className="chiffres">
        <div>
          <dt>À résoudre</dt>
          <dd>{stats.ouverts}</dd>
        </div>
        <div className={stats.en_retard ? 'alerte-sla' : undefined}>
          <dt>
            <Link to="/tickets?en_retard=1">En retard</Link>
          </dt>
          <dd>{stats.en_retard}</dd>
        </div>
        {!estDemandeur && (
          <div>
            <dt>
              <Link to="/tickets?technicien_id=aucun">Non assignés</Link>
            </dt>
            <dd>{stats.non_assignes}</dd>
          </div>
        )}
        <div>
          <dt>Résolus dans les délais</dt>
          <dd>{stats.sla_respecte === null ? 'Aucun résolu' : `${stats.sla_respecte} %`}</dd>
        </div>
      </dl>

      <div className="tableau-de-bord">
        {retards.data?.data.length > 0 && (
          <section className="urgents">
            <h2>{estDemandeur ? 'Vos tickets en retard' : 'À traiter en premier'}</h2>
            <ListeTickets tickets={retards.data.data.slice(0, 5)} />
          </section>
        )}

        <aside className="a-faire">
          {listesPour(user).map((liste) => (
            <PetiteListe key={liste.titre} {...liste} />
          ))}
        </aside>

        <div className="graphiques">
          <Barres titre="Tickets par statut" lignes={enLignes(stats.par_statut, STATUTS, 'statut')} />
          <Barres titre="Tickets par priorité" lignes={enLignes(stats.par_priorite, PRIORITES, 'priorite')} />
        </div>
      </div>
    </>
  )
}
