import { useState } from 'react'
import { PRIORITES } from '../tickets'
import { useApi } from '../useApi'
import Champ from './Champ'
import Chargement from './Chargement'

/** Formulaire commun à la création et à la modification. */
export default function TicketForm({ ticket, bouton, onEnvoyer }) {
  const categories = useApi('/categories')
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  if (!categories.data) return <Chargement erreur={categories.erreur} onReessayer={categories.recharger} />

  async function envoyer(event) {
    event.preventDefault()
    const donnees = Object.fromEntries(new FormData(event.currentTarget))
    setErreur(null)
    setEnvoi(true)
    try {
      await onEnvoyer({ ...donnees, categorie_id: Number(donnees.categorie_id) })
    } catch (e) {
      setErreur(e)
      setEnvoi(false)
    }
  }

  const erreurs = erreur?.champs ?? {}

  return (
    <form className="formulaire" onSubmit={envoyer}>
      {erreur && !Object.keys(erreurs).length && (
        <p className="alerte" role="alert">
          {erreur.message}
        </p>
      )}
      <Champ label="Titre" name="titre" required maxLength={255} defaultValue={ticket?.titre} erreur={erreurs.titre} />
      <Champ
        as="textarea"
        label="Description"
        name="description"
        required
        rows={6}
        maxLength={5000}
        defaultValue={ticket?.description}
        erreur={erreurs.description}
      />
      <Champ
        as="select"
        label="Catégorie"
        name="categorie_id"
        required
        defaultValue={ticket?.categorie.id ?? ''}
        erreur={erreurs.categorie_id}
      >
        <option value="" disabled>
          Choisir…
        </option>
        {categories.data.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nom}
          </option>
        ))}
      </Champ>
      <Champ
        as="select"
        label="Priorité"
        name="priorite"
        required
        defaultValue={ticket?.priorite ?? 'P3'}
        erreur={erreurs.priorite}
      >
        {Object.entries(PRIORITES).map(([valeur, nom]) => (
          <option key={valeur} value={valeur}>
            {nom}
          </option>
        ))}
      </Champ>
      <button type="submit" disabled={envoi}>
        {envoi ? 'Envoi…' : bouton}
      </button>
    </form>
  )
}
