import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import FullPageLoader from '../common/FullPageLoader.jsx';
import { canAccessPath, getHomePath } from '../../config/roles.js';

// For the login page: signed-in users are sent on, to the page they originally asked for when it is theirs
export default function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageLoader label="Checking your session" />;

  if (user) {
    const from = location.state && location.state.from;
    const target =
      from && canAccessPath(user.role, from.pathname)
        ? `${from.pathname}${from.search || ''}${from.hash || ''}`
        : getHomePath(user.role);
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
