import { Navigate, Route, Routes } from 'react-router'
import { peutEcrireArticle, useAuth } from './auth'
import Layout from './components/Layout'
import Accueil from './pages/Accueil'
import Parametres from './pages/admin/Parametres'
import Utilisateurs from './pages/admin/Utilisateurs'
import Article from './pages/articles/Article'
import Articles from './pages/articles/Articles'
import EcrireArticle from './pages/articles/EcrireArticle'
import Connexion from './pages/Connexion'
import Inscription from './pages/Inscription'
import ModifierTicket from './pages/ModifierTicket'
import NouveauTicket from './pages/NouveauTicket'
import Ticket from './pages/Ticket'
import Tickets from './pages/Tickets'

export default function App() {
  const { user } = useAuth()

  // Le vrai contrôle d'accès est dans l'API. Ici, on choisit juste les pages à montrer.
  if (!user) {
    return (
      <Routes>
        <Route path="/connexion" element={<Connexion />} />
        <Route path="/inscription" element={<Inscription />} />
        <Route path="*" element={<Navigate to="/connexion" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Accueil />} />
        <Route path="tickets" element={<Tickets />} />
        {user.role === 'demandeur' && <Route path="tickets/nouveau" element={<NouveauTicket />} />}
        <Route path="tickets/:id" element={<Ticket />} />
        <Route path="tickets/:id/modifier" element={<ModifierTicket />} />
        {user.role !== 'demandeur' && (
          <>
            <Route path="articles" element={<Articles />} />
            <Route path="articles/:id" element={<Article />} />
          </>
        )}
        {peutEcrireArticle(user) && (
          <>
            <Route path="articles/nouveau" element={<EcrireArticle />} />
            <Route path="articles/:id/modifier" element={<EcrireArticle />} />
          </>
        )}
        {user.role === 'admin' && (
          <>
            <Route path="utilisateurs" element={<Utilisateurs />} />
            <Route path="parametres" element={<Parametres />} />
          </>
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
