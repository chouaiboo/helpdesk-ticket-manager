import { useCallback, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useSearchParams } from 'react-router'
import { useAuth } from '../auth'
import Chargement from '../components/Chargement'
import { Priorite, Sla, Statut } from '../components/Etiquettes'
import { dateCourte, PRIORITES, STATUTS } from '../tickets'
import { useApi } from '../useApi'

/**
 * Boîte de réception : la liste à gauche, la page ouverte à droite (Outlet).
 * Sur petit écran, on voit l'une ou l'autre.
 */
export default function Tickets() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const estDemandeur = user.role === 'demandeur'
  const estTechnicien = user.role === 'n1' || user.role === 'n2'

  // Les filtres sont dans l'adresse : ils restent quand on ouvre un ticket
  const [params, setParams] = useSearchParams()
  const [signal, setSignal] = useState(0)
  const actualiserListe = useCallback(() => setSignal((n) => n + 1), [])
  const { data, erreur, recharger } = useApi(`/tickets?${params}`, signal)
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

  const filtres = [
    ['statut', 'Statut', Object.entries(STATUTS)],
    ['priorite', 'Priorité', Object.entries(PRIORITES)],
    ['categorie_id', 'Catégorie', (categories.data ?? []).map((c) => [c.id, c.nom])],
    ...(estDemandeur
      ? []
      : [['technicien_id', 'Technicien', [['aucun', 'Non assigné'], ...(techniciens.data ?? []).map((t) => [t.id, t.name])]]]),
  ]
  const nombreFiltres = filtres.filter(([nom]) => params.get(nom)).length

  return (
    <div className={pathname === '/tickets' ? 'boite' : 'boite ouverte'}>
      <section className="fil" aria-label="Liste des tickets">
        <div className="fil-entete">
          <div className="titre-page">
            <h1>{estDemandeur ? 'Mes tickets' : 'Tickets'}</h1>
            {estDemandeur && (
              <Link className="bouton" to="/tickets/nouveau">
                Nouveau ticket
              </Link>
            )}
          </div>

          <form
            className="recherche"
            onSubmit={(event) => {
              event.preventDefault()
              filtrer('recherche', new FormData(event.currentTarget).get('recherche').trim())
            }}
          >
            <input
              key={params.get('recherche') ?? ''}
              type="search"
              name="recherche"
              maxLength={100}
              aria-label="Titre du ticket"
              placeholder="Titre du ticket"
              defaultValue={params.get('recherche') ?? ''}
            />
            <button className="secondaire">Rechercher</button>
          </form>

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

          <details>
            <summary>Filtres{nombreFiltres > 0 && ` (${nombreFiltres})`}</summary>
            <div className="filtres">
              {filtres.map(([nom, label, options]) => (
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
            </div>
          </details>
        </div>

        {!data ? (
          <div className="fil-vide">
            <Chargement erreur={erreur} onReessayer={recharger} />
          </div>
        ) : data.data.length === 0 ? (
          <p className="fil-vide">
            {params.size
              ? 'Aucun ticket ne correspond à ces filtres.'
              : estDemandeur
                ? "Vous n'avez pas encore de ticket."
                : 'Aucun ticket pour le moment.'}
          </p>
        ) : (
          <>
            <ul className="fil-liste">
              {data.data.map((ticket) => (
                <li key={ticket.id}>
                  <NavLink to={{ pathname: `/tickets/${ticket.id}`, search: params.toString() }}>
                    <span className="fil-ligne">
                      <span>{estDemandeur ? (ticket.technicien?.name ?? 'Non assigné') : ticket.demandeur.name}</span>
                      <time dateTime={ticket.cree_le}>{dateCourte(ticket.cree_le)}</time>
                    </span>
                    <strong>{ticket.titre}</strong>
                    <span className="fil-ligne">
                      <span className="boutons">
                        <Priorite priorite={ticket.priorite} />
                        <Statut statut={ticket.statut} />
                      </span>
                      <Sla ticket={ticket} />
                    </span>
                  </NavLink>
                </li>
              ))}
            </ul>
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
                  {data.meta.current_page} sur {data.meta.last_page}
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
      </section>

      <div className="lecture">
        <Outlet context={actualiserListe} />
      </div>
    </div>
  )
}

/** À droite tant qu'aucun ticket n'est ouvert. */
export const AucunTicket = () => (
  <div className="lecture-vide">
    <img src="/favicon.svg" alt="" width="72" height="72" />
    <p>Choisissez un ticket dans la liste pour l'ouvrir ici.</p>
  </div>
)
