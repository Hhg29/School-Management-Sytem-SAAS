import { Navigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import FullPageLoader from '../common/FullPageLoader.jsx';
import { getHomePath } from '../../config/roles.js';

export default function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  return <Navigate to={user ? getHomePath(user.role) : '/login'} replace />;
}
