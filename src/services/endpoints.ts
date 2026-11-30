/**
 * Endereços dos serviços que o app usa e a regra de comunicação segura
 * (Etapa 8). Tudo num só lugar: para trocar um endereço, é aqui.
 *
 * Regra: **fora do modo de desenvolvimento, só https**. Em http qualquer um
 * na mesma rede (Wi-Fi público, por exemplo) consegue ler o tráfego —
 * inclusive a senha no login e o token de sessão.
 *
 * - MusicBrainz e Cover Art Archive: sempre https.
 * - Backend próprio: em desenvolvimento roda no computador, na rede local,
 *   em http (o Expo Go descobre o IP sozinho). Num build de produção o
 *   endereço vem de EXPO_PUBLIC_API_URL e precisa ser https; se não for, o
 *   app recusa a conexão antes de mandar qualquer dado.
 */
export const MUSICBRAINZ_URL = 'https://musicbrainz.org/ws/2';
export const COVER_ART_URL = 'https://coverartarchive.org';
/** Porta padrão do servidor (pasta `server/`) em desenvolvimento. */
export const DEV_API_PORT = 3333;

export const isHttps = (url: string) => /^https:\/\//i.test(url);

interface ApiUrlInput {
  /** EXPO_PUBLIC_API_URL, se definida no .env. */
  envUrl?: string;
  platform: string;
  /** Host da página quando o app roda no navegador. */
  webHostname?: string;
  /** "192.168.0.10:8081" — o Expo Go informa o IP do computador que roda o Expo. */
  expoHostUri?: string;
}

/**
 * Endereço do backend. Com EXPO_PUBLIC_API_URL definida, usa ela (sem a barra
 * final). Senão, o mesmo computador que roda o Expo, na porta 3333.
 */
export function resolveApiUrl({ envUrl, platform, webHostname, expoHostUri }: ApiUrlInput): string {
  if (envUrl) return envUrl.replace(/\/+$/, '');
  const host = platform === 'web' ? webHostname : expoHostUri?.split(':')[0];
  return `http://${host || 'localhost'}:${DEV_API_PORT}`;
}

/**
 * Mensagem de erro se o endereço não puder ser usado, ou null se puder.
 * http só é aceito em desenvolvimento (`isDev` = `__DEV__` do React Native).
 */
export function insecureUrlError(url: string, isDev: boolean): string | null {
  if (isHttps(url) || isDev) return null;
  return 'Conexão bloqueada: o servidor precisa usar https. Avise o suporte do Sleeve.';
}
