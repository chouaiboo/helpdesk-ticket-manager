import { Link } from 'react-router'
import { useAuth } from '../auth'
import Barres from '../components/Barres'
import Chargement from '../components/Chargement'
import { PRIORITES, STATUTS } from '../tickets'
import { useApi } from '../useApi'

const enLignes = (nombres, labels, filtre) =>
  Object.entries(labels).map(([cle, label]) => ({
    cle,
    label,
    nombre: nombres[cle],
    lien: `/tickets?${filtre}=${cle}`,
  }))

export default function Accueil() {
  const { user } = useAuth()
  const { data: stats, erreur, recharger } = useApi('/statistiques')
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

      <div className="graphiques">
        <Barres titre="Tickets par statut" lignes={enLignes(stats.par_statut, STATUTS, 'statut')} />
        <Barres titre="Tickets par priorité" lignes={enLignes(stats.par_priorite, PRIORITES, 'priorite')} />
      </div>
    </>
  )
}
