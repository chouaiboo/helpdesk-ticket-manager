import { useState } from 'react'
import Champ from './Champ'
import Marque from './Marque'

/** Formulaire commun à la connexion et à l'inscription. */
export default function FormulaireAuth({ titre, champs, bouton, onEnvoyer, children }) {
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  async function envoyer(event) {
    event.preventDefault()
    const donnees = Object.fromEntries(new FormData(event.currentTarget))
    setErreur(null)
    setEnvoi(true)
    try {
      await onEnvoyer(donnees)
    } catch (e) {
      setErreur(e)
      setEnvoi(false)
    }
  }

  const erreurs = erreur?.champs ?? {}
  const sansChamp = erreur && Object.keys(erreurs).length === 0

  return (
    <main className="auth">
      <div className="auth-image">
        <Marque />
        {/* Exemple décoratif : le parcours d'un ticket */}
        <div className="billet" aria-hidden="true">
          <div className="souche">
            <span>n° 128</span>
            <span className="priorite P2">P2</span>
          </div>
          <div className="billet-corps">
            <strong>Imprimante hors ligne</strong>
            <span>Pris en charge, reste 3 h 40</span>
          </div>
        </div>
        <p>Un problème informatique ? Ouvrez un ticket et suivez sa résolution.</p>
      </div>
      <div className="auth-formulaire">
      <h1>{titre}</h1>
      <form onSubmit={envoyer}>
        {sansChamp && (
          <p className="alerte" role="alert">
            {erreur.message}
          </p>
        )}
        {champs.map((champ) => (
          <Champ key={champ.name} required erreur={erreurs[champ.name]} {...champ} />
        ))}
        <button type="submit" disabled={envoi}>
          {envoi ? 'Envoi…' : bouton}
        </button>
      </form>
      <p>{children}</p>
      </div>
    </main>
  )
}
