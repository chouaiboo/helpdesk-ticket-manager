import { useCallback, useEffect, useState } from 'react'
import { api, effacerToken, garderToken, lireToken } from '../api'
import { AuthContext } from '../auth'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [chargement, setChargement] = useState(() => Boolean(lireToken()))
  const [erreur, setErreur] = useState(null)

  // Au démarrage, un token gardé permet de retrouver l'utilisateur
  const retrouver = useCallback(async () => {
    try {
      setUser(await api('/moi'))
    } catch (e) {
      if (e.statut !== 401) setErreur(e.message)
    } finally {
      setChargement(false)
    }
  }, [])

  useEffect(() => {
    if (lireToken()) retrouver()
  }, [retrouver])

  useEffect(() => {
    const fermer = () => {
      effacerToken()
      setUser(null)
    }
    window.addEventListener('session-expiree', fermer)
    return () => window.removeEventListener('session-expiree', fermer)
  }, [])

  async function ouvrirSession(chemin, body) {
    const { token, user } = await api(chemin, { method: 'POST', body })
    garderToken(token)
    setUser(user)
  }

  async function deconnexion() {
    // Même si le serveur ne répond pas, on ferme la session ici
    await api('/deconnexion', { method: 'POST' }).catch(() => {})
    effacerToken()
    setUser(null)
  }

  if (chargement) return <p className="message-page">Chargement…</p>
  if (erreur) {
    return (
      <div className="message-page">
        <p>{erreur}</p>
        <button
          onClick={() => {
            setErreur(null)
            setChargement(true)
            retrouver()
          }}
        >
          Réessayer
        </button>
      </div>
    )
  }

  return (
    <AuthContext
      value={{
        user,
        connexion: (body) => ouvrirSession('/connexion', body),
        inscription: (body) => ouvrirSession('/inscription', body),
        deconnexion,
      }}
    >
      {children}
    </AuthContext>
  )
}
