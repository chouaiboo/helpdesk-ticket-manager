import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../auth'
import Chargement from '../components/Chargement'
import { Priorite, Sla, Statut } from '../components/Etiquettes'
import { dateHeure, PRIORITES, STATUTS } from '../tickets'
import { useApi } from '../useApi'

export default function Tickets() {
  const { user } = useAuth()
  const estDemandeur = user.role === 'demandeur'
  const estTechnicien = user.role === 'n1' || user.role === 'n2'

  // Les filtres sont dans l'adresse : on peut recharger ou partager la page
  const [params, setParams] = useSearchParams()
  const { data, erreur, recharger } = useApi(`/tickets?${params}`)
  const categories = useApi('/categories')
  const techniciens = useApi(estDemandeur ? null : '/techniciens')

  function filtrer(nom, valeur) {
    const suite = new URLSearchParams(params)
    if (valeur) suite.set(nom, valeur)
    else suite.delete(nom)
    if (nom !== 'page') suite.delete('page')
    setParams(suite)
  }

  const vues = [
    ['Tous', ''],
    ...(estTechnicien ? [['Mes tickets', `technicien_id=${user.id}`]] : []),
    ...(estDemandeur ? [] : [['Non assignés', 'technicien_id=aucun']]),
    ['En retard', 'en_retard=1'],
  ]

  const listes = [
    ['statut', 'Statut', Object.entries(STATUTS)],
    ['priorite', 'Priorité', Object.entries(PRIORITES)],
    ['categorie_id', 'Catégorie', (categories.data ?? []).map((c) => [c.id, c.nom])],
    ...(estDemandeur
      ? []
      : [['technicien_id', 'Technicien', [['aucun', 'Non assigné'], ...(techniciens.data ?? []).map((t) => [t.id, t.name])]]]),
  ]

  return (
    <>
      <div className="titre-page">
        <h1>{estDemandeur ? 'Mes tickets' : 'Tickets'}</h1>
        {estDemandeur && (
          <Link className="bouton" to="/tickets/nouveau">
            Nouveau ticket
          </Link>
        )}
      </div>

      <nav className="vues" aria-label="Vues rapides">
        {vues.map(([nom, recherche]) => (
          <Link
            key={nom}
            to={{ search: recherche }}
            aria-current={params.toString() === recherche ? 'page' : undefined}
          >
            {nom}
          </Link>
        ))}
      </nav>

      <form
        className="filtres"
        onSubmit={(event) => {
          event.preventDefault()
          filtrer('recherche', new FormData(event.currentTarget).get('recherche').trim())
        }}
      >
        {listes.map(([nom, label, options]) => (
          <label key={nom}>
            {label}
            <select value={params.get(nom) ?? ''} onChange={(event) => filtrer(nom, event.target.value)}>
              <option value="">Tous</option>
              {options.map(([valeur, texte]) => (
                <option key={valeur} value={valeur}>
                  {texte}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Titre
          <input
            key={params.get('recherche') ?? ''}
            type="search"
            name="recherche"
            maxLength={100}
            defaultValue={params.get('recherche') ?? ''}
          />
        </label>
        <button className="secondaire">Rechercher</button>
      </form>

      {!data ? (
        <Chargement erreur={erreur} onReessayer={recharger} />
      ) : data.data.length === 0 ? (
        <p>
          {params.size
            ? 'Aucun ticket ne correspond à ces filtres.'
            : estDemandeur
              ? "Vous n'avez pas encore de ticket."
              : 'Aucun ticket pour le moment.'}
        </p>
      ) : (
        <>
          <table className="tickets">
            <thead>
              <tr>
                <th>Priorité</th>
                <th>Ticket</th>
                <th>Statut</th>
                <th>Technicien</th>
                <th>SLA</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((ticket) => (
                <tr key={ticket.id}>
                  <td>
                    <Priorite priorite={ticket.priorite} />
                  </td>
                  <td className="ticket-titre">
                    <Link to={`/tickets/${ticket.id}`}>{ticket.titre}</Link>
                    <small>
                      n° {ticket.id}, {ticket.categorie.nom}
                      {!estDemandeur && `, ${ticket.demandeur.name}`}, {dateHeure(ticket.cree_le)}
                    </small>
                  </td>
                  <td>
                    <Statut statut={ticket.statut} />
                  </td>
                  <td>{ticket.technicien?.name ?? <span className="doux">Non assigné</span>}</td>
                  <td>
                    <Sla ticket={ticket} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.meta.last_page > 1 && (
            <div className="pagination">
              <button
                className="secondaire"
                disabled={data.meta.current_page === 1}
                onClick={() => filtrer('page', data.meta.current_page - 1)}
              >
                Précédent
              </button>
              <span>
                Page {data.meta.current_page} sur {data.meta.last_page}
              </span>
              <button
                className="secondaire"
                disabled={data.meta.current_page === data.meta.last_page}
                onClick={() => filtrer('page', data.meta.current_page + 1)}
              >
                Suivant
              </button>
            </div>
          )}
        </>
      )}
    </>
  )
}
