import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export const ROLES = {
  demandeur: 'Demandeur',
  n1: 'Technicien N1',
  n2: 'Technicien N2',
  admin: 'Administrateur',
}

/** Le N2 et l'admin écrivent la base de connaissances, le N1 la lit. */
export const peutEcrireArticle = (user) => user.role === 'n2' || user.role === 'admin'
