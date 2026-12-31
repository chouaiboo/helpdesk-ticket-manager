const CLE_TOKEN = 'helpdesk_token'

export const lireToken = () => localStorage.getItem(CLE_TOKEN)
export const garderToken = (token) => localStorage.setItem(CLE_TOKEN, token)
export const effacerToken = () => localStorage.removeItem(CLE_TOKEN)

/** Erreur de l'API : message à afficher + erreurs par champ de formulaire. */
export class ErreurApi extends Error {
  constructor(message, statut, champs = {}) {
    super(message)
    this.statut = statut
    this.champs = champs
  }
}

const MESSAGES = {
  401: 'Votre session a expiré. Reconnectez-vous.',
  403: "Vous n'avez pas accès à cette action.",
  404: 'Élément introuvable.',
  429: 'Trop d’essais. Réessayez dans une minute.',
}

export async function api(chemin, { method = 'GET', body } = {}) {
  const token = lireToken()
  let reponse
  try {
    reponse = await fetch(`/api${chemin}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new ErreurApi('Serveur injoignable. Vérifiez votre connexion.', 0)
  }

  if (reponse.status === 204) return null
  const data = await reponse.json().catch(() => ({}))
  if (reponse.ok) return data

  // Token expiré ou annulé : l'application revient à la page de connexion
  if (reponse.status === 401) window.dispatchEvent(new Event('session-expiree'))

  // Laravel renvoie { champ: [messages] }, on garde le premier de chaque champ
  const champs = Object.fromEntries(
    Object.entries(data.errors ?? {}).map(([champ, messages]) => [champ, messages[0]]),
  )
  throw new ErreurApi(
    MESSAGES[reponse.status] ?? 'Une erreur est survenue. Réessayez.',
    reponse.status,
    champs,
  )
}
