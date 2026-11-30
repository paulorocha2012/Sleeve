import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { Session, User } from '@/types';
import { useSecureSession } from '@/storage/useSecureSession';
import { api } from '@/services/api';

/** Nome usado quando ainda não há ninguém logado (conta de demonstração paulo@sleeve.app). */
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
 * a senha e devolve `{ user, token }`. Essa sessão fica salva no aparelho,
 * então quem fecha o app logado já abre nas abas.
 *
 * Etapa 8: a sessão fica no armazenamento seguro (Keychain/Keystore, ver
 * `useSecureSession`), não mais no AsyncStorage. O token vence no servidor
 * (30 dias por padrão); quando ele recusa o token (401), o `ReviewsContext`
 * chama `signOut`. A senha nunca é guardada no aparelho.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession, ready] = useSecureSession();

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
