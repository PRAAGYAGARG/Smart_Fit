import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authHttpClient,
  clearAccessToken,
  performTokenRefresh,
  registerAuthFailureHandler,
  setAccessToken,
} from '../api/axiosClient';
import { wakeBackendServices } from '../utils/wakeup';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [tokenExpiresAt, setTokenExpiresAt] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [authAlert, setAuthAlert] = useState(null);

  const applySession = useCallback((data) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    if (data.expiresInSeconds) {
      setTokenExpiresAt(Date.now() + data.expiresInSeconds * 1000);
    }
  }, []);

  useEffect(() => {
    registerAuthFailureHandler((message, code) => {
      clearAccessToken();
      setUser(null);
      setTokenExpiresAt(null);
      setAuthAlert({ type: code === 'TOKEN_REUSE_DETECTED' ? 'error' : 'info', message });
    });

    // Silent refresh on initial mount / page reload using HttpOnly refresh_token cookie
    wakeBackendServices();
    let mounted = true;
    performTokenRefresh()
      .then((data) => {
        if (mounted) {
          applySession(data);
        }
      })
      .catch((err) => {
        if (mounted) {
          const code = err.response?.data?.error || err.response?.headers?.['x-auth-error'];
          if (code === 'TOKEN_REUSE_DETECTED') {
            setAuthAlert({
              type: 'error',
              message:
                'For your account safety, your session was signed out due to unusual activity. Please sign in again.',
            });
          }
          clearAccessToken();
          setUser(null);
        }
      })
      .finally(() => {
        if (mounted) {
          setIsBootstrapping(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [applySession]);

  const login = useCallback(
    async (credentials) => {
      setAuthAlert(null);
      const res = await authHttpClient.post('/auth/login', credentials);
      applySession(res.data);
      return res.data;
    },
    [applySession]
  );

  const signup = useCallback(
    async (payload) => {
      setAuthAlert(null);
      const res = await authHttpClient.post('/auth/signup', payload);
      applySession(res.data);
      return res.data;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await authHttpClient.post('/auth/logout');
    } finally {
      clearAccessToken();
      setUser(null);
      setTokenExpiresAt(null);
    }
  }, []);

  const manualRotateRefresh = useCallback(async () => {
    const data = await performTokenRefresh();
    applySession(data);
    return data;
  }, [applySession]);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isBootstrapping,
    authAlert,
    clearAuthAlert: () => setAuthAlert(null),
    tokenExpiresAt,
    login,
    signup,
    logout,
    manualRotateRefresh,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
