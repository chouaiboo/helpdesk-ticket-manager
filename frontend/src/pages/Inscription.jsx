import { Link } from 'react-router'
import { useAuth } from '../auth'
import FormulaireAuth from '../components/FormulaireAuth'

const CHAMPS = [
  { name: 'name', label: 'Nom complet', autoComplete: 'name', maxLength: 255 },
  { name: 'email', label: 'E-mail', type: 'email', autoComplete: 'username' },
  {
    name: 'password',
    label: 'Mot de passe (8 caractères minimum)',
    type: 'password',
    autoComplete: 'new-password',
    minLength: 8,
  },
  {
    name: 'password_confirmation',
    label: 'Confirmer le mot de passe',
    type: 'password',
    autoComplete: 'new-password',
  },
]

export default function Inscription() {
  const { inscription } = useAuth()
  return (
    <FormulaireAuth titre="Créer un compte" champs={CHAMPS} bouton="Créer le compte" onEnvoyer={inscription}>
      Déjà un compte ? <Link to="/connexion">Se connecter</Link>
    </FormulaireAuth>
  )
}
