import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { authService } from '../services/authService.js';
import { setUnauthorizedHandler } from '../services/api.js';
import { TOKEN_KEY, tokenStorage } from '../utils/storage.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null); // Teacher / Student record behind the login
  // Only "loading" at start-up when there is a stored token to verify, so signed-out visitors see no flash
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.get()));

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    setProfile(null);
  }, []);

  // Restore the session on page load
  useEffect(() => {
    if (!tokenStorage.get()) return undefined;
    let active = true;

    authService
      .me()
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setProfile(data.profile);
      })
      .catch(() => {
        if (active) clearSession();
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [clearSession]);

  // Any 401 from the API (expired token, deactivated account, password changed elsewhere) ends the session
  useEffect(() => {
    setUnauthorizedHandler((message) => {
      setUser(null);
      setProfile(null);
      setLoading(false);
      toast.error(message || 'Your session has expired. Please sign in again.', { id: 'session-ended' });
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // Signing out in another tab signs out this one too
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === TOKEN_KEY && !event.newValue) {
        setUser(null);
        setProfile(null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await authService.login(email, password);
    tokenStorage.set(data.token);
    setUser(data.user);
    setProfile(data.profile);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // The server cookie is a convenience; the local session ends either way
    }
    clearSession();
  }, [clearSession]);

  const updateProfile = useCallback(async (payload) => {
    const data = await authService.updateProfile(payload);
    setUser(data.user);
    return data.user;
  }, []);

  // The server issues a fresh token because the old one stops working after a password change
  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const data = await authService.changePassword(currentPassword, newPassword);
    tokenStorage.set(data.token);
    setUser(data.user);
    return data;
  }, []);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      isAuthenticated: Boolean(user),
      role: user ? user.role : null,
      login,
      logout,
      updateProfile,
      changePassword,
    }),
    [user, profile, loading, login, logout, updateProfile, changePassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
