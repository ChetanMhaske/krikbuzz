import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  loginRequest,
  persistAuth,
  setUnauthorizedHandler,
  signupRequest,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const applySession = useCallback((data) => {
    if (!data?.token || !data?.user) {
      throw new Error('Invalid authentication response from server');
    }
    persistAuth(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await loginRequest({ email, password });
      return applySession(data);
    },
    [applySession]
  );

  const signup = useCallback(
    async ({ name, email, password }) => {
      const data = await signupRequest({ name, email, password });
      return applySession(data);
    },
    [applySession]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      login,
      signup,
      logout,
    }),
    [user, token, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
