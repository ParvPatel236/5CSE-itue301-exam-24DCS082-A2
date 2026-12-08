import { createContext, useCallback, useContext, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'medislot_auth';

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { user: null, token: '', role: '', authReady: true };
    const parsed = JSON.parse(raw);
    const restoredUser = parsed.user || null;
    const restoredToken = parsed.token || '';
    const restoredRole = String(parsed.role || restoredUser?.role || '').trim().toLowerCase();
    return {
      user: restoredUser,
      token: restoredToken,
      role: restoredRole,
      authReady: true,
    };
  } catch {
    return { user: null, token: '', role: '', authReady: true };
  }
}

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => loadStoredAuth());

  const login = useCallback((userData, authToken) => {
    const userRole = String(userData?.role || '').trim().toLowerCase();
    const normalizedUser = userData ? { ...userData, role: userRole } : null;
    const nextState = {
      user: normalizedUser,
      token: authToken || '',
      role: userRole,
      authReady: true,
    };

    setAuthState(nextState);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ user: normalizedUser, token: nextState.token, role: userRole })
      );
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  const logout = useCallback(() => {
    setAuthState({ user: null, token: '', role: '', authReady: true });

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <AuthContext.Provider value={{ ...authState, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
