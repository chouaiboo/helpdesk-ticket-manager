import { Link, NavLink, Outlet } from 'react-router'
import { ROLES, useAuth } from '../auth'

export default function Layout() {
  const { user, deconnexion } = useAuth()
  return (
    <>
      <header className="entete">
        <Link to="/" className="marque">
          Helpdesk
        </Link>
        <nav aria-label="Menu principal">
          <NavLink to="/">Tableau de bord</NavLink>
          <NavLink to="/tickets">Tickets</NavLink>
          {user.role !== 'demandeur' && <NavLink to="/articles">Base de connaissances</NavLink>}
          {user.role === 'admin' && (
            <>
              <NavLink to="/utilisateurs">Utilisateurs</NavLink>
              <NavLink to="/parametres">Paramètres</NavLink>
            </>
          )}
        </nav>
        <div className="compte">
          <span>
            {user.name} <small>{ROLES[user.role]}</small>
          </span>
          <button className="secondaire" onClick={deconnexion}>
            Se déconnecter
          </button>
        </div>
      </header>
      <main className="contenu">
        <Outlet />
      </main>
    </>
  )
}
