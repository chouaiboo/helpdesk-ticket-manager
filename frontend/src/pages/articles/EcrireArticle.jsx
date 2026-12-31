import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { api } from '../../api'
import Champ from '../../components/Champ'
import Chargement from '../../components/Chargement'
import { useApi } from '../../useApi'

/**
 * Création (/articles/nouveau) ou modification (/articles/:id/modifier).
 * Avec ?ticket=12, l'article documente ce ticket et lui est lié.
 */
export default function EcrireArticle() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const ticketId = id ? null : params.get('ticket')
  const navigate = useNavigate()
  const source = useApi(id ? `/articles/${id}` : ticketId ? `/tickets/${ticketId}` : null)
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  if ((id || ticketId) && !source.data) return <Chargement erreur={source.erreur} onReessayer={source.recharger} />

  async function envoyer(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    setErreur(null)
    setEnvoi(true)
    try {
      if (id) {
        await api(`/articles/${id}`, { method: 'PUT', body })
        navigate(`/articles/${id}`)
      } else {
        const article = await api('/articles', {
          method: 'POST',
          body: ticketId ? { ...body, ticket_id: Number(ticketId) } : body,
        })
        navigate(ticketId ? `/tickets/${ticketId}` : `/articles/${article.id}`)
      }
    } catch (e) {
      setErreur(e)
      setEnvoi(false)
    }
  }

  const erreurs = erreur?.champs ?? {}

  return (
    <>
      <h1>{id ? "Modifier l'article" : ticketId ? `Documenter le ticket n° ${ticketId}` : 'Nouvel article'}</h1>
      <form className="formulaire" onSubmit={envoyer}>
        {erreur && !Object.keys(erreurs).length && (
          <p className="alerte" role="alert">
            {erreur.message}
          </p>
        )}
        <Champ label="Titre du problème" name="titre" required maxLength={255} defaultValue={source.data?.titre} erreur={erreurs.titre} />
        <Champ
          as="textarea"
          label="Solution, étape par étape"
          name="solution"
          required
          rows={10}
          maxLength={10000}
          defaultValue={source.data?.solution}
          erreur={erreurs.solution}
        />
        <div className="boutons">
          <button disabled={envoi}>{envoi ? 'Envoi…' : 'Enregistrer'}</button>
          <button type="button" className="secondaire" onClick={() => navigate(-1)}>
            Annuler
          </button>
        </div>
      </form>
    </>
  )
}
