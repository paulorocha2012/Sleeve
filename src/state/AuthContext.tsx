import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { Session, User } from '@/types';
import { KEYS } from '@/storage/storage';
import { usePersistentState } from '@/storage/usePersistentState';
import { api } from '@/services/api';

/** Nome da conta de demonstração criada pelo servidor (paulo@sleeve.app / 123456). */
export const DEMO_USER_NAME = 'Paulo R.';

interface AuthContextValue {
  user: User | null;
  /** Token que o servidor devolveu no login; vai em toda requisição protegida. */
  token: string | null;
  /** false enquanto a sessão salva ainda está sendo lida do aparelho. */
  ready: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (name: string, email: string, password: string) => Promise<User>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Sessão do usuário. Desde a Etapa 5 o login é feito no backend: ele confere
 * a senha e devolve `{ user, token }`. Essa sessão continua salva no
 * aparelho (`sleeve:sessao`), então quem fecha o app logado já abre nas abas.
 * Se o servidor recusar o token depois (401), o `ReviewsContext` chama `signOut`.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [saved, setSession, ready] = usePersistentState<Session | null>(KEYS.session, null);
  // Sessões da Etapa 4 eram só { name, email }, sem token: valem como deslogado.
  const session = saved && 'token' in saved ? saved : null;

  const signIn = useCallback(async (email: string, password: string) => {
    const next = await api<Session>('/auth/login', { method: 'POST', body: { email, password } });
    setSession(next);
    return next.user;
  }, [setSession]);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const next = await api<Session>('/auth/signup', { method: 'POST', body: { name, email, password } });
    setSession(next);
    return next.user;
  }, [setSession]);

  const token = session?.token ?? null;
  const signOut = useCallback(() => {
    // Avisa o servidor para invalidar o token; se falhar, sai do mesmo jeito.
    if (token) api('/auth/logout', { method: 'POST', token }).catch(() => undefined);
    setSession(null);
  }, [token, setSession]);

  const value = useMemo(
    () => ({ user: session?.user ?? null, token, ready, signIn, signUp, signOut }),
    [session, token, ready, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth precisa ser usado dentro de um AuthProvider');
  }
  return ctx;
}

/** Validação simples de formato de e-mail, só para dar feedback imediato no formulário. */
export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
