import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import FullPageLoader from '../common/FullPageLoader.jsx';
import Forbidden from '../../pages/shared/Forbidden.jsx';

// Requires a signed-in user and, when `roles` is given, one of those roles.
// Wrap page groups with it: <Route element={<ProtectedRoute roles={['admin']} />}>...</Route>
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader label="Checking your session" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Forbidden />;

  return <Outlet />;
}
