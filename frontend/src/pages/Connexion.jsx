import { Link } from 'react-router'
import { useAuth } from '../auth'
import FormulaireAuth from '../components/FormulaireAuth'

const CHAMPS = [
  { name: 'email', label: 'E-mail', type: 'email', autoComplete: 'username' },
  { name: 'password', label: 'Mot de passe', type: 'password', autoComplete: 'current-password' },
]

export default function Connexion() {
  const { connexion } = useAuth()
  return (
    <FormulaireAuth titre="Connexion" champs={CHAMPS} bouton="Se connecter" onEnvoyer={connexion}>
      Pas encore de compte ? <Link to="/inscription">Créer un compte</Link>
    </FormulaireAuth>
  )
}
