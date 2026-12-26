import { Navigate, Route, Routes, Link, useLocation } from 'react-router-dom';
import { Layout } from './components/layout';
import { Empty } from './components/ui';
import { useApp } from './hooks/app';
import Admin from './pages/Admin';
import Dashboard from './pages/Dashboard';
import { KbDetail, KbEditor, KbList } from './pages/Kb';
import Logs from './pages/Logs';
import Login from './pages/Login';
import { ForgotPassword, ResetPassword } from './pages/PasswordReset';
import Queues from './pages/Queues';
import Reports from './pages/Reports';
import TicketDetail from './pages/TicketDetail';
import TicketNew from './pages/TicketNew';
import Tickets from './pages/Tickets';
import type { ReactNode } from 'react';

function Protected({ children }: { children: ReactNode }) {
  const { user } = useApp();
  const location = useLocation();
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Layout>{children}</Layout>;
}
function Home() {
  const { user } = useApp();
  if (user?.role === 'end_user') return <Navigate to="/tickets?scope=mine" replace />;
  return <Dashboard />;
}
const NotFound = () => (
  <div className="card">
    <Empty title="404 — page not found" hint="The page you asked for does not exist." />
    <p style={{ textAlign: 'center' }}>
      <Link className="btn" to="/">
        Go to dashboard
      </Link>{' '}
      <Link className="btn secondary" to="/login">
        Go to login
      </Link>
    </p>
  </div>
);

export default function App() {
  const { user } = useApp();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route
        path="/"
        element={
          <Protected>
            <Home />
          </Protected>
        }
      />
      <Route
        path="/tickets"
        element={
          <Protected>
            <Tickets />
          </Protected>
        }
      />
      <Route
        path="/tickets/new"
        element={
          <Protected>
            <TicketNew />
          </Protected>
        }
      />
      <Route
        path="/tickets/:id"
        element={
          <Protected>
            <TicketDetail />
          </Protected>
        }
      />
      <Route
        path="/queues"
        element={
          <Protected>
            <Queues />
          </Protected>
        }
      />
      <Route
        path="/kb"
        element={
          <Protected>
            <KbList />
          </Protected>
        }
      />
      <Route
        path="/kb/new"
        element={
          <Protected>
            <KbEditor />
          </Protected>
        }
      />
      <Route
        path="/kb/:id"
        element={
          <Protected>
            <KbDetail />
          </Protected>
        }
      />
      <Route
        path="/kb/:id/edit"
        element={
          <Protected>
            <KbEditor />
          </Protected>
        }
      />
      <Route
        path="/reports"
        element={
          <Protected>
            <Reports />
          </Protected>
        }
      />
      <Route
        path="/logs"
        element={
          <Protected>
            <Logs />
          </Protected>
        }
      />
      <Route
        path="/admin"
        element={
          <Protected>
            <Admin />
          </Protected>
        }
      />
      <Route
        path="*"
        element={
          user ? (
            <Protected>
              <NotFound />
            </Protected>
          ) : (
            <div className="login-wrap">
              <main className="login-card" style={{ width: '100%' }}>
                <NotFound />
              </main>
            </div>
          )
        }
      />
    </Routes>
  );
}
