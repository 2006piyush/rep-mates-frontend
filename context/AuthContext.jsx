import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authModalMessage, setAuthModalMessage] = useState('Join REP MATES to be part of the journey.');

  const refreshMe = useCallback(async () => {
    const token = await getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data || null);
      return res.data || null;
    } catch {
      await setStoredToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = useCallback(async (identifier, password) => {
    const res = await api.post('/auth/login', { identifier, password });
    await setStoredToken(res.data.token);
    setUser(res.data.user);
    setAuthModalVisible(false);
    return res.data.user;
  }, []);

  const register = useCallback(async (form) => {
    const res = await api.post('/auth/register', form);
    await setStoredToken(res.data.token);
    setUser(res.data.user);
    setAuthModalVisible(false);
    return res.data;
  }, []);

  const googleSignIn = useCallback(async (idToken, accountType = 'FITNESS_USER', mode = 'LOGIN') => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
    const res = await api.post('/auth/google', { idToken, accountType, mode, timezone });
    await setStoredToken(res.data.token);
    setUser(res.data.user);
    setAuthModalVisible(false);
    return res.data;
  }, []);

  const clearSession = useCallback(async () => {
    await setStoredToken(null);
    setUser(null);
    setAuthModalVisible(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {}
    await clearSession();
  }, [clearSession]);

  const openAuthModal = useCallback((customMsg) => {
    setAuthModalMessage(customMsg || 'Join REP MATES to be part of the journey.');
    setAuthModalVisible(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalVisible(false);
  }, []);

  // Helper: guard personal actions for guests without forcing a login redirect
  const requireAuth = useCallback((actionFn, customMsg) => {
    if (!user) {
      openAuthModal(customMsg);
      return false;
    }
    if (typeof actionFn === 'function') {
      actionFn();
    }
    return true;
  }, [user, openAuthModal]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isGuest: !user,
        isGymOwner: user?.role === 'GYM_OWNER',
        isAdmin: user?.role === 'ADMIN',
        loading,
        login,
        register,
        googleSignIn,
        logout,
        clearSession,
        refreshMe,
        requireAuth,
        authModalVisible,
        authModalMessage,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
