import { useState } from 'react'

/** Lance une action de l'API : bloque les boutons pendant l'envoi et garde l'erreur à afficher. */
export function useAction() {
  const [erreur, setErreur] = useState(null)
  const [envoi, setEnvoi] = useState(false)

  async function lancer(action) {
    setErreur(null)
    setEnvoi(true)
    try {
      await action()
    } catch (e) {
      setErreur(Object.values(e.champs ?? {})[0] ?? e.message)
    } finally {
      setEnvoi(false)
    }
  }

  return { lancer, erreur, envoi }
}
