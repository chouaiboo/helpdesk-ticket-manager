import { delaiUtilise, STATUTS, texteSla } from '../tickets'

export const Statut = ({ statut }) => <span className={`statut ${statut}`}>{STATUTS[statut]}</span>

export const Priorite = ({ priorite }) => <span className={`priorite ${priorite}`}>{priorite}</span>

/** Délai SLA. Tant que le ticket est ouvert, une jauge montre le temps déjà utilisé. */
export function Sla({ ticket }) {
  const utilise = delaiUtilise(ticket)
  return (
    <span className={ticket.sla_depasse ? 'sla depasse' : utilise > 75 && !ticket.resolu_le ? 'sla proche' : 'sla'}>
      {texteSla(ticket)}
      {!ticket.resolu_le && (
        <span className="jauge" aria-hidden="true">
          <span style={{ width: `${Math.min(100, Math.max(3, utilise))}%` }} />
        </span>
      )}
    </span>
  )
}

export const Initiales = ({ nom }) => (
  <span className="initiales" aria-hidden="true">
    {nom
      .split(' ')
      .slice(0, 2)
      .map((mot) => mot[0])
      .join('')
      .toUpperCase()}
  </span>
)

/** Parcours du ticket. "En attente" prend la place de "En cours". */
export function Parcours({ statut }) {
  const etapes = ['nouveau', statut === 'en_attente' ? 'en_attente' : 'en_cours', 'resolu', 'ferme']
  const actuelle = etapes.indexOf(statut)
  return (
    <ol className="parcours" aria-label="Statut du ticket">
      {etapes.map((etape, i) => (
        <li
          key={etape}
          className={i < actuelle ? 'passee' : i === actuelle ? 'actuelle' : undefined}
          aria-current={i === actuelle ? 'step' : undefined}
        >
          {STATUTS[etape]}
        </li>
      ))}
    </ol>
  )
}
