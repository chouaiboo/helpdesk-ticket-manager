import { Link, useSearchParams } from 'react-router'
import { peutEcrireArticle, useAuth } from '../../auth'
import Chargement from '../../components/Chargement'
import { useApi } from '../../useApi'

export default function Articles() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const recherche = params.get('recherche') ?? ''
  const { data, erreur, recharger } = useApi(`/articles?${new URLSearchParams({ recherche })}`)

  return (
    <>
      <div className="titre-page">
        <h1>Base de connaissances</h1>
        {peutEcrireArticle(user) && (
          <Link className="bouton" to="/articles/nouveau">
            Nouvel article
          </Link>
        )}
      </div>

      <form
        className="recherche seule"
        onSubmit={(event) => {
          event.preventDefault()
          const texte = new FormData(event.currentTarget).get('recherche').trim()
          setParams(texte ? { recherche: texte } : {})
        }}
      >
        <input
          key={recherche}
          type="search"
          name="recherche"
          maxLength={100}
          aria-label="Titre ou solution"
          placeholder="Titre ou solution"
          defaultValue={recherche}
        />
        <button className="secondaire">Rechercher</button>
      </form>

      {!data ? (
        <Chargement erreur={erreur} onReessayer={recharger} />
      ) : data.length === 0 ? (
        <p>{recherche ? 'Aucun article ne correspond à cette recherche.' : 'Aucun article pour le moment.'}</p>
      ) : (
        <ul className="articles">
          {data.map((article) => (
            <li key={article.id}>
              <Link to={`/articles/${article.id}`}>{article.titre}</Link>
              <span className="doux">
                {article.nombre_tickets > 0
                  ? `Utilisé dans ${article.nombre_tickets} ticket${article.nombre_tickets > 1 ? 's' : ''}`
                  : 'Pas encore utilisé'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
