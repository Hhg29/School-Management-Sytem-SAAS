import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from './useAuth.js';

export default function useLogout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return useCallback(async () => {
    await logout();
    navigate('/login', { replace: true });
  }, [logout, navigate]);
}
