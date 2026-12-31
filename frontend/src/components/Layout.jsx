import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { ROLES, useAuth } from '../auth'
import Icone from './Icone'
import Marque from './Marque'

export default function Layout() {
  const { user, deconnexion } = useAuth()
  // La boîte de tickets prend toute la largeur, avec un menu réduit aux icônes
  const pleinePage = useLocation().pathname.startsWith('/tickets')

  const menu = [
    ['/', 'tableau', 'Tableau de bord'],
    ['/tickets', 'tickets', 'Tickets'],
    ...(user.role !== 'demandeur' ? [['/articles', 'articles', 'Base de connaissances']] : []),
    ...(user.role === 'admin'
      ? [
          ['/utilisateurs', 'utilisateurs', 'Utilisateurs'],
          ['/parametres', 'parametres', 'Paramètres'],
        ]
      : []),
  ]

  return (
    <div className={pleinePage ? 'cadre pleine-page' : 'cadre'}>
      <header className="barre-laterale">
        <Link to="/" className="accueil">
          <Marque />
        </Link>
        <nav aria-label="Menu principal">
          {menu.map(([lien, icone, nom]) => (
            <NavLink key={lien} to={lien} title={pleinePage ? nom : undefined}>
              <Icone nom={icone} />
              <span>{nom}</span>
            </NavLink>
          ))}
        </nav>
        <div className="compte">
          <div>
            <strong>{user.name}</strong>
            <span>{ROLES[user.role]}</span>
          </div>
          <button onClick={deconnexion} title={pleinePage ? `Se déconnecter (${user.name})` : undefined}>
            <Icone nom="sortir" />
            <span>Se déconnecter</span>
          </button>
        </div>
      </header>
      <main className="contenu">
        <Outlet />
      </main>
    </div>
  )
}
