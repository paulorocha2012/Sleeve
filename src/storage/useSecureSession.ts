import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Session } from '@/types';
import { KEYS } from './storage';
import { loadSecureJSON, saveSecureJSON, SECURE_KEYS } from './secureStorage';

const isSession = (value: unknown): value is Session =>
  typeof value === 'object' && value !== null && 'token' in value && 'user' in value;

/**
 * A sessão salva no aparelho, no armazenamento seguro (Etapa 8).
 *
 * Ao abrir o app:
 * 1. lê a sessão do SecureStore;
 * 2. se não tem lá, procura no lugar antigo (AsyncStorage, Etapas 5–7). Se
 *    achar, **move** para o SecureStore e apaga do AsyncStorage — quem já
 *    estava logado continua logado, e o token sai do arquivo sem proteção.
 *
 * Devolve `[session, setSession, ready]`, como o `usePersistentState`.
 */
export function useSecureSession() {
  const [session, setSessionState] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      let stored = await loadSecureJSON<Session | null>(SECURE_KEYS.session, null);
      const legacy = await AsyncStorage.getItem(KEYS.legacySession).catch(() => null);
      if (legacy !== null) {
        const parsed: unknown = (() => {
          try {
            return JSON.parse(legacy);
          } catch {
            return null;
          }
        })();
        if (!stored && isSession(parsed)) {
          stored = parsed;
          await saveSecureJSON(SECURE_KEYS.session, parsed);
        }
        await AsyncStorage.removeItem(KEYS.legacySession).catch(() => undefined);
      }
      if (!active) return;
      setSessionState(isSession(stored) ? stored : null);
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const setSession = useCallback((next: Session | null) => {
    setSessionState(next);
    saveSecureJSON(SECURE_KEYS.session, next);
  }, []);

  return [session, setSession, ready] as const;
}
