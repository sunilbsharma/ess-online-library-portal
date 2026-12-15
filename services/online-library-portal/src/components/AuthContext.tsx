import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../api';
import type { CreateAccountRequest, LoginRequest, Member } from '../api/types';

interface AuthContextValue {
  member: Member | null;
  loading: boolean;
  login: (input: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  createAccount: (input: CreateAccountRequest) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loggedOut = localStorage.getItem('logged-out') === 'true';
    if (loggedOut) {
      setLoading(false);
      return;
    }
    void api.getCurrentUser()
      .then(setMember)
      .catch(() => setMember(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (input: LoginRequest) => {
    const response = await api.login(input);
    localStorage.removeItem('logged-out');
    setMember(response.member);
  };

  const logout = async () => {
    await api.logout();
    localStorage.setItem('logged-out', 'true');
    setMember(null);
  };

  const createAccount = async (input: CreateAccountRequest) => {
    const response = await api.createAccount(input);
    localStorage.removeItem('logged-out');
    setMember(response.member);
  };

  return <AuthContext.Provider value={{ member, loading, login, logout, createAccount }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
