import { STATUTS, texteSla } from '../tickets'

export const Statut = ({ statut }) => <span className={`statut ${statut}`}>{STATUTS[statut]}</span>

export const Priorite = ({ priorite }) => <span className={`priorite ${priorite}`}>{priorite}</span>

export const Sla = ({ ticket }) => (
  <span className={ticket.sla_depasse ? 'sla depasse' : 'sla'}>{texteSla(ticket)}</span>
)
