import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AuthApiError, getCurrentUser, login, logout } from '../services/authApi';
import type { AdminUser, Credentials } from '../types';

interface AuthContextValue {
  user: AdminUser | null;
  checking: boolean;
  sessionError: string | null;
  signIn: (credentials: Credentials) => Promise<void>;
  signOut: () => Promise<void>;
  endSession: () => void;
  refreshSession: (signal: AbortSignal) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal).then((currentUser) => {
      if (!controller.signal.aborted) setUser(currentUser);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !(error instanceof AuthApiError && error.status === 401)) {
        setSessionError(error instanceof AuthApiError ? error.message : 'Could not reach website authentication. Check the backend connection.');
      }
    }).finally(() => {
      if (!controller.signal.aborted) setChecking(false);
    });
    return () => controller.abort();
  }, []);

  const endSession = useCallback(() => {
    setUser(null);
    setSessionError(null);
  }, []);
  const refreshSession = useCallback(async (signal: AbortSignal) => {
    try {
      const current = await getCurrentUser(signal);
      if (!signal.aborted) setUser(current);
    } catch (error) {
      if (!signal.aborted && error instanceof AuthApiError && error.status === 401) endSession();
    }
  }, [endSession]);

  async function signIn(credentials: Credentials) {
    setSessionError(null);
    setUser(await login(credentials));
  }

  async function signOut() {
    await logout();
    endSession();
  }

  return (
    <AuthContext.Provider value={{ user, checking, sessionError, signIn, signOut, endSession, refreshSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider is required.');
  return context;
}
