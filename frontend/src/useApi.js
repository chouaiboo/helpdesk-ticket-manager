import { useCallback, useEffect, useState } from 'react'
import { api } from './api'

/**
 * Charge une adresse de l'API. Les anciennes données restent affichées
 * pendant un rechargement. Avec chemin = null, rien n'est chargé.
 * Changer "signal" recharge aussi les données.
 */
export function useApi(chemin, signal) {
  const [etat, setEtat] = useState({ data: null, erreur: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!chemin) return
    let actif = true
    api(chemin).then(
      (data) => actif && setEtat({ data, erreur: null }),
      (erreur) => actif && setEtat({ data: null, erreur }),
    )
    // Si on change de filtre très vite, une vieille réponse est ignorée
    return () => {
      actif = false
    }
  }, [chemin, version, signal])

  const recharger = useCallback(() => setVersion((v) => v + 1), [])
  return { ...etat, recharger }
}
