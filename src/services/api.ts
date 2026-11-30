import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { insecureUrlError, resolveApiUrl } from './endpoints';

/** Quanto tempo esperar o servidor antes de desistir. */
const TIMEOUT_MS = 8000;

/**
 * Endereço do backend (regras em `endpoints.ts`). Por padrão é o mesmo
 * computador que roda o Expo; para outro endereço, defina
 * `EXPO_PUBLIC_API_URL` no `.env` (modelo em `.env.example`).
 */
export const API_URL = resolveApiUrl({
  envUrl: process.env.EXPO_PUBLIC_API_URL,
  platform: Platform.OS,
  webHostname: typeof window !== 'undefined' ? window.location?.hostname : undefined,
  expoHostUri: Constants.expoConfig?.hostUri,
});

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
 * Única função que faz requisições ao backend. Converte o corpo para JSON,
 * manda o token de sessão e transforma qualquer falha em `ApiError` com uma
 * mensagem pronta para mostrar ao usuário (o servidor responde `{ error }`).
 *
 * Etapa 8: antes de qualquer coisa confere se o endereço é seguro (https
 * fora do modo dev). Endereço inseguro → nenhum dado sai do aparelho.
 */
export async function api<T>(path: string, { method = 'GET', body, token }: Options = {}): Promise<T> {
  const insecure = insecureUrlError(API_URL, __DEV__);
  if (insecure) throw new ApiError(insecure, 0);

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
