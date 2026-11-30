import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Chaves usadas no AsyncStorage. Cada chave guarda um JSON com uma lista
 * (ou objeto) inteira — ver docs/etapa-04.md para o formato de cada uma.
 * Desde a Etapa 5 as avaliações vivem no backend; aqui fica só um cache.
 * Nada sensível fica aqui: o token de sessão vai para o SecureStore (Etapa 8).
 */
export const KEYS = {
  /**
   * Onde a sessão ficava até a Etapa 7. Desde a Etapa 8 a sessão (com o
   * token) fica no armazenamento seguro (`secureStorage.ts`); esta chave só
   * é lida uma vez, para mover a sessão antiga de lugar e apagá-la daqui.
   */
  legacySession: 'sleeve:sessao',
  /** Cópia do último feed recebido do servidor (Etapa 5). */
  feedCache: 'sleeve:feed-cache',
  drafts: 'sleeve:rascunhos',
  listens: 'sleeve:escutas',
  wantList: 'sleeve:quero-ouvir',
  /** Álbuns já abertos no app, por id (Etapa 6). */
  albums: 'sleeve:albuns',
  /** Foto de perfil de cada conta: { [userId]: endereço do arquivo } (Etapa 7). */
  profilePhotos: 'sleeve:fotos-perfil',
} as const;

/** Lê uma chave e converte de JSON. Se não existir (primeira abertura) ou der erro, devolve `fallback`. */
export async function loadJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch (error) {
    console.warn(`Falha ao ler "${key}" do armazenamento`, error);
    return fallback;
  }
}

/** Converte para JSON e grava, substituindo o que havia na chave. */
export async function saveJSON<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Falha ao gravar "${key}" no armazenamento`, error);
  }
}

