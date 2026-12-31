import { useState } from 'react'
import { api } from '../../api'
import { ROLES, useAuth } from '../../auth'
import Champ from '../../components/Champ'
import Chargement from '../../components/Chargement'
import { Initiales } from '../../components/Etiquettes'
import { useApi } from '../../useApi'

export default function Utilisateurs() {
  const { user: moi } = useAuth()
  const { data, erreur, recharger } = useApi('/utilisateurs')
  // null : formulaire fermé, {} : nouvel utilisateur, sinon l'utilisateur à modifier
  const [edition, setEdition] = useState(null)
  const [erreurSuppression, setErreurSuppression] = useState(null)

  if (!data) return <Chargement erreur={erreur} onReessayer={recharger} />

  async function supprimer(utilisateur) {
    if (!window.confirm(`Supprimer le compte de ${utilisateur.name} ? Cette action est définitive.`)) return
    setErreurSuppression(null)
    try {
      await api(`/utilisateurs/${utilisateur.id}`, { method: 'DELETE' })
      setEdition(null)
      recharger()
    } catch (e) {
      setErreurSuppression(e.champs.utilisateur ?? e.message)
    }
  }

  return (
    <>
      <div className="titre-page">
        <h1>Utilisateurs</h1>
        {!edition && <button onClick={() => setEdition({})}>Nouvel utilisateur</button>}
      </div>

      {edition && (
        <FormulaireUtilisateur
          key={edition.id ?? 'nouveau'}
          utilisateur={edition}
          estMoi={edition.id === moi.id}
          onAnnuler={() => setEdition(null)}
          onEnregistre={() => {
            setEdition(null)
            recharger()
          }}
        />
      )}

      {erreurSuppression && (
        <p className="alerte" role="alert">
          {erreurSuppression}
        </p>
      )}

      <table className="gestion">
        <thead>
          <tr>
            <th>Nom</th>
            <th>E-mail</th>
            <th>Rôle</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.map((u) => (
            <tr key={u.id}>
              <td>
                <span className="personne">
                  <Initiales nom={u.name} />
                  {u.name}
                </span>
              </td>
              <td>{u.email}</td>
              <td>{ROLES[u.role]}</td>
              <td className="boutons">
                <button
                  className="lien"
                  aria-label={`Modifier ${u.name}`}
                  onClick={() => {
                    setEdition(u)
                    window.scrollTo(0, 0)
                  }}
                >
                  Modifier
                </button>
                {u.id !== moi.id && (
                  <button className="lien" aria-label={`Supprimer ${u.name}`} onClick={() => supprimer(u)}>
                    Supprimer
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function FormulaireUtilisateur({ utilisateur, estMoi, onAnnuler, onEnregistre }) {
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)
  const existe = Boolean(utilisateur.id)
  const erreurs = erreur?.champs ?? {}

  async function envoyer(event) {
    event.preventDefault()
    // Un champ désactivé n'est pas dans FormData : on remet le rôle actuel
    const body = { role: utilisateur.role, ...Object.fromEntries(new FormData(event.currentTarget)) }
    setErreur(null)
    setEnvoi(true)
    try {
      await api(existe ? `/utilisateurs/${utilisateur.id}` : '/utilisateurs', { method: existe ? 'PUT' : 'POST', body })
      onEnregistre()
    } catch (e) {
      setErreur(e)
      setEnvoi(false)
    }
  }

  return (
    <form className="formulaire panneau" onSubmit={envoyer}>
      <h2>{existe ? `Modifier ${utilisateur.name}` : 'Nouvel utilisateur'}</h2>
      {erreur && !Object.keys(erreurs).length && (
        <p className="alerte" role="alert">
          {erreur.message}
        </p>
      )}
      <Champ label="Nom complet" name="name" required maxLength={255} defaultValue={utilisateur.name} erreur={erreurs.name} />
      <Champ label="E-mail" name="email" type="email" required defaultValue={utilisateur.email} erreur={erreurs.email} />
      <Champ
        as="select"
        label={estMoi ? 'Rôle (vous ne pouvez pas changer le vôtre)' : 'Rôle'}
        name="role"
        disabled={estMoi}
        defaultValue={utilisateur.role ?? 'n1'}
        erreur={erreurs.role}
      >
        {Object.entries(ROLES).map(([valeur, nom]) => (
          <option key={valeur} value={valeur}>
            {nom}
          </option>
        ))}
      </Champ>
      <Champ
        label={existe ? 'Nouveau mot de passe (vide : ne pas changer)' : 'Mot de passe (8 caractères minimum)'}
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required={!existe}
        erreur={erreurs.password}
      />
      <div className="boutons">
        <button disabled={envoi}>{envoi ? 'Envoi…' : 'Enregistrer'}</button>
        <button type="button" className="secondaire" onClick={onAnnuler}>
          Annuler
        </button>
      </div>
    </form>
  )
}
