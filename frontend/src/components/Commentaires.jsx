import { useState } from 'react'
import { api } from '../api'
import { ROLES, useAuth } from '../auth'
import { dateHeure } from '../tickets'
import { useApi } from '../useApi'
import Champ from './Champ'
import Chargement from './Chargement'
import { Initiales } from './Etiquettes'

export default function Commentaires({ ticket, signal, onEnvoye }) {
  const { user } = useAuth()
  const estDemandeur = user.role === 'demandeur'
  const chemin = `/tickets/${ticket.id}/commentaires`
  const { data, erreur, recharger } = useApi(chemin, signal)
  const [texte, setTexte] = useState('')
  const [erreurEnvoi, setErreurEnvoi] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  async function envoyer(event) {
    event.preventDefault()
    // Deux boutons distincts : le type est toujours un choix volontaire
    const type = event.nativeEvent.submitter.value
    setErreurEnvoi(null)
    setEnvoi(true)
    try {
      await api(chemin, { method: 'POST', body: { texte, type } })
      setTexte('')
      recharger()
      onEnvoye()
    } catch (e) {
      setErreurEnvoi(e.champs?.texte ?? e.message)
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <section>
      <h2>Échanges</h2>
      {!data ? (
        <Chargement erreur={erreur} onReessayer={recharger} />
      ) : data.length === 0 ? (
        <p className="doux">Aucun message pour le moment.</p>
      ) : (
        <ol className="commentaires">
          {data.map((c) => (
            <li key={c.id} className={c.type}>
              <Initiales nom={c.auteur.name} />
              <header>
                <strong>{c.auteur.name}</strong> <span className="doux">{ROLES[c.auteur.role]}</span>
                {c.type === 'interne' && <span className="marque-interne">Note interne</span>}
                <time dateTime={c.cree_le}>{dateHeure(c.cree_le)}</time>
              </header>
              <p>{c.texte}</p>
            </li>
          ))}
        </ol>
      )}

      {ticket.actions.commenter && (
        <form className="reponse" onSubmit={envoyer}>
          <Champ
            as="textarea"
            label="Votre message"
            rows={4}
            required
            maxLength={5000}
            value={texte}
            onChange={(event) => setTexte(event.target.value)}
            erreur={erreurEnvoi}
          />
          <div className="boutons">
            <button value="client" disabled={envoi}>
              {estDemandeur ? 'Envoyer' : 'Répondre au demandeur'}
            </button>
            {!estDemandeur && (
              <button value="interne" className="secondaire" disabled={envoi}>
                Ajouter en note interne
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  )
}
