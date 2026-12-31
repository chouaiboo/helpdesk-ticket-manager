import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { peutEcrireArticle, useAuth } from '../auth'
import { useApi } from '../useApi'
import Champ from './Champ'

/** Article de la base de connaissances lié au ticket. Pas affiché au demandeur. */
export default function ArticleTicket({ ticket, onChange }) {
  const { user } = useAuth()
  const peutLier = ticket.actions.lier_article
  const { data: articles } = useApi(peutLier ? '/articles' : null)
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  if (user.role === 'demandeur' || (!peutLier && !ticket.article)) return null

  async function lier(event) {
    setErreur(null)
    setEnvoi(true)
    try {
      const id = event.target.value
      await api(`/tickets/${ticket.id}/article`, { method: 'PUT', body: { article_kb_id: id ? Number(id) : null } })
      onChange()
    } catch (e) {
      setErreur(e.champs?.article_kb_id ?? e.message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <section className="article-ticket">
      {ticket.article && (
        <p>
          Solution : <Link to={`/articles/${ticket.article.id}`}>{ticket.article.titre}</Link>
        </p>
      )}
      {peutLier && articles && (
        <Champ as="select" label="Article lié" disabled={envoi} value={ticket.article?.id ?? ''} onChange={lier} erreur={erreur}>
          <option value="">Aucun</option>
          {articles.map((a) => (
            <option key={a.id} value={a.id}>
              {a.titre}
            </option>
          ))}
        </Champ>
      )}
      {peutLier && !ticket.article && peutEcrireArticle(user) && (
        <Link to={`/articles/nouveau?ticket=${ticket.id}`}>Documenter la solution</Link>
      )}
    </section>
  )
}
