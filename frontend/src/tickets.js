export const STATUTS = {
  nouveau: 'Nouveau',
  en_cours: 'En cours',
  en_attente: 'En attente',
  resolu: 'Résolu',
  ferme: 'Fermé',
}

export const PRIORITES = {
  P1: 'P1, service arrêté',
  P2: 'P2, haute',
  P3: 'P3, normale',
  P4: 'P4, basse',
}

/** Texte du bouton qui fait passer un ticket d'un statut à un autre. */
export function libelleAction(de, vers) {
  if (vers === 'en_cours') {
    return { nouveau: 'Prendre en charge', en_attente: 'Reprendre' }[de] ?? 'Rouvrir'
  }
  return {
    en_attente: 'Mettre en attente',
    resolu: 'Marquer comme résolu',
    ferme: 'Confirmer et fermer',
  }[vers]
}

const formatDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
export const dateHeure = (iso) => formatDate.format(new Date(iso))

function duree(ms) {
  const minutes = Math.floor(Math.abs(ms) / 60000)
  const jours = Math.floor(minutes / 1440)
  const heures = Math.floor((minutes % 1440) / 60)
  if (jours) return `${jours} j ${heures} h`
  if (heures) return `${heures} h ${String(minutes % 60).padStart(2, '0')}`
  return `${minutes} min`
}

/** Délai SLA lisible : temps restant, retard, ou résultat final. */
export function texteSla(ticket) {
  if (ticket.resolu_le) return ticket.sla_depasse ? 'Dépassé' : 'Respecté'
  const reste = new Date(ticket.sla_echeance) - Date.now()
  return reste < 0 ? `Retard ${duree(reste)}` : `Reste ${duree(reste)}`
}
