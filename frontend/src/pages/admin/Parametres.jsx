import { useState } from 'react'
import { api } from '../../api'
import Chargement from '../../components/Chargement'
import { PRIORITES } from '../../tickets'
import { useApi } from '../../useApi'

export default function Parametres() {
  const slas = useApi('/slas')
  const categories = useApi('/categories')
  const [nouvelle, setNouvelle] = useState(0)

  return (
    <>
      <h1>Paramètres</h1>
      <div className="graphiques">
        <section>
          <h2>Délais SLA</h2>
          <p className="doux">Un nouveau délai compte pour les prochains tickets. Les tickets existants gardent leur échéance.</p>
          {!slas.data ? (
            <Chargement erreur={slas.erreur} onReessayer={slas.recharger} />
          ) : (
            slas.data.map((sla) => (
              <LigneEditable
                key={sla.priorite}
                label={`${PRIORITES[sla.priorite]} (heures)`}
                nom="heures"
                type="number"
                min={1}
                max={720}
                valeur={sla.heures}
                onEnregistrer={(heures) => api(`/slas/${sla.priorite}`, { method: 'PUT', body: { heures: Number(heures) } })}
              />
            ))
          )}
        </section>

        <section>
          <h2>Catégories</h2>
          <p className="doux">Une catégorie utilisée par des tickets ne peut pas être supprimée.</p>
          {!categories.data ? (
            <Chargement erreur={categories.erreur} onReessayer={categories.recharger} />
          ) : (
            <>
              {categories.data.map((categorie) => (
                <LigneEditable
                  key={categorie.id}
                  label="Nom de la catégorie"
                  labelCache
                  nom="nom"
                  maxLength={100}
                  valeur={categorie.nom}
                  onEnregistrer={(nom) => api(`/categories/${categorie.id}`, { method: 'PUT', body: { nom } })}
                  onSupprimer={async () => {
                    await api(`/categories/${categorie.id}`, { method: 'DELETE' })
                    categories.recharger()
                  }}
                />
              ))}
              <LigneEditable
                key={`nouvelle-${nouvelle}`}
                label="Nouvelle catégorie"
                nom="nom"
                maxLength={100}
                valeur=""
                bouton="Ajouter"
                onEnregistrer={async (nom) => {
                  await api('/categories', { method: 'POST', body: { nom } })
                  categories.recharger()
                  setNouvelle((n) => n + 1)
                }}
              />
            </>
          )}
        </section>
      </div>
    </>
  )
}

/** Un champ avec son bouton. "Enregistrer" apparaît seulement si la valeur a changé. */
function LigneEditable({ label, labelCache, nom, valeur, bouton = 'Enregistrer', onEnregistrer, onSupprimer, ...input }) {
  const [texte, setTexte] = useState(String(valeur))
  const [enregistre, setEnregistre] = useState(String(valeur))
  const [message, setMessage] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  async function lancer(action, succes) {
    setMessage(null)
    setEnvoi(true)
    try {
      await action()
      succes?.()
    } catch (e) {
      setMessage({ erreur: true, texte: e.champs?.[nom] ?? e.message })
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <form
      className="ligne-editable"
      onSubmit={(event) => {
        event.preventDefault()
        lancer(
          () => onEnregistrer(texte.trim()),
          () => {
            setEnregistre(texte)
            setMessage({ texte: 'Enregistré' })
          },
        )
      }}
    >
      <label>
        <span className={labelCache ? 'cache' : undefined}>{label}</span>
        <input required value={texte} onChange={(event) => setTexte(event.target.value)} {...input} />
      </label>
      {(bouton !== 'Enregistrer' || texte !== enregistre) && (
        <button disabled={envoi || !texte.trim()}>{bouton}</button>
      )}
      {onSupprimer && (
        <button
          type="button"
          className="lien"
          disabled={envoi}
          aria-label={`Supprimer ${valeur}`}
          onClick={() => window.confirm(`Supprimer la catégorie « ${valeur} » ?`) && lancer(onSupprimer)}
        >
          Supprimer
        </button>
      )}
      {message && (
        <p className={message.erreur ? 'champ-erreur' : 'doux'} role="status">
          {message.texte}
        </p>
      )}
    </form>
  )
}
