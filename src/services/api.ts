import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Porta em que o servidor (pasta `server/`) escuta. */
const PORT = 3333;
/** Quanto tempo esperar o servidor antes de desistir. */
const TIMEOUT_MS = 8000;

/**
 * Endereço do backend. Por padrão é o mesmo computador que roda o Expo:
 * o Expo Go já sabe o IP dele (`hostUri`, ex.: "192.168.0.10:8081"), então
 * o celular não precisa de configuração. Para outro endereço, defina
 * `EXPO_PUBLIC_API_URL` no `.env` (ex.: http://192.168.0.10:3333).
 */
function baseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const host = Platform.OS === 'web' ? window.location.hostname : Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:${PORT}`;
}

export const API_URL = baseUrl();

/** Erro vindo do backend. `status` 0 = não conseguiu falar com o servidor. */
export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
}

/**
 * Única função que faz requisições HTTP no app. Converte o corpo para JSON,
 * manda o token de sessão e transforma qualquer falha em `ApiError` com uma
 * mensagem pronta para mostrar ao usuário (o servidor responde `{ error }`).
 */
export async function api<T>(path: string, { method = 'GET', body, token }: Options = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('Não foi possível falar com o servidor. Confira a conexão e tente de novo.', 0);
  } finally {
    clearTimeout(timer);
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error ?? `Erro ${res.status} no servidor.`, res.status);
  return data as T;
}

/** Mensagem de qualquer erro, para `showFeedback`. */
export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Algo deu errado. Tente de novo.';
}
