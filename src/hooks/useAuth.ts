import { useState, useEffect, useCallback } from 'react';
import { checkSession, loginUser, logoutUser } from '../services/api';

export interface UseAuthReturn {
  authenticated: boolean;
  user: string | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    try {
      const data = await checkSession();
      setAuthenticated(data.authenticated);
      setUser(data.user || null);
    } catch {
      setAuthenticated(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const login = useCallback(async (username: string, password: string) => {
    await loginUser(username, password);
    await checkAuth();
  }, [checkAuth]);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore logout errors, still clear local state
    }
    setAuthenticated(false);
    setUser(null);
  }, []);

  return {
    authenticated,
    user,
    loading,
    login,
    logout,
    checkAuth,
  };
}
