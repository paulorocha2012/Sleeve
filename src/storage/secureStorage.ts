import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/**
 * Armazenamento seguro para credenciais (Etapa 8).
 *
 * O token de sessão dá acesso à conta, então não fica mais no AsyncStorage
 * (um arquivo comum, sem criptografia). Vai para o **SecureStore**:
 * - iOS: Keychain, criptografado pelo sistema;
 * - Android: criptografado com uma chave do Android Keystore.
 *
 * `WHEN_UNLOCKED_THIS_DEVICE_ONLY`: só pode ser lido com o aparelho
 * desbloqueado e não vai para backups/outros aparelhos.
 *
 * No navegador (usado só no vídeo de demonstração) não existe SecureStore;
 * lá cai no AsyncStorage (localStorage). Limitação registrada em docs/etapa-08.md.
 */
export const SECURE_KEYS = {
  /** Sessão: { user, token }. O SecureStore só aceita letras, números, ".", "-" e "_" na chave. */
  session: 'sleeve.sessao',
} as const;

const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

const isWeb = () => Platform.OS === 'web';

export async function loadSecureJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = isWeb() ? await AsyncStorage.getItem(key) : await SecureStore.getItemAsync(key, OPTIONS);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch (error) {
    // Ex.: o sistema perdeu a chave de criptografia → trata como deslogado.
    console.warn(`Falha ao ler "${key}" do armazenamento seguro`, error);
    return fallback;
  }
}

/** Grava (ou apaga, com `value = null`). */
export async function saveSecureJSON<T>(key: string, value: T | null): Promise<void> {
  try {
    if (value === null) {
      if (isWeb()) await AsyncStorage.removeItem(key);
      else await SecureStore.deleteItemAsync(key, OPTIONS);
      return;
    }
    const raw = JSON.stringify(value);
    if (isWeb()) await AsyncStorage.setItem(key, raw);
    else await SecureStore.setItemAsync(key, raw, OPTIONS);
  } catch (error) {
    console.warn(`Falha ao gravar "${key}" no armazenamento seguro`, error);
  }
}
