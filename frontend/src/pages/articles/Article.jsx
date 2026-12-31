import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../../api'
import { peutEcrireArticle, useAuth } from '../../auth'
import Chargement from '../../components/Chargement'
import { dateHeure } from '../../tickets'
import { useApi } from '../../useApi'

export default function Article() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: article, erreur, recharger } = useApi(`/articles/${id}`)
  const [erreurSuppression, setErreurSuppression] = useState(null)

  async function supprimer() {
    if (!window.confirm(`Supprimer l'article « ${article.titre} » ? Cette action est définitive.`)) return
    try {
      await api(`/articles/${id}`, { method: 'DELETE' })
      navigate('/articles')
    } catch (e) {
      setErreurSuppression(e.message)
    }
  }

  return (
    <>
      <Link to="/articles">Retour à la base de connaissances</Link>
      {!article ? (
        <Chargement erreur={erreur} onReessayer={recharger} />
      ) : (
        <article className="article">
          <h1>{article.titre}</h1>
          <p className="description">{article.solution}</p>
          <p className="doux">
            {article.auteur ? `Écrit par ${article.auteur.name}` : 'Auteur supprimé'}, modifié le {dateHeure(article.modifie_le)}
          </p>
          {erreurSuppression && (
            <p className="alerte" role="alert">
              {erreurSuppression}
            </p>
          )}
          {peutEcrireArticle(user) && (
            <div className="boutons">
              <Link to={`/articles/${id}/modifier`}>Modifier</Link>
              <button className="danger" onClick={supprimer}>
                Supprimer
              </button>
            </div>
          )}
        </article>
      )}
    </>
  )
}
