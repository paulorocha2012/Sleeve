import { Platform } from 'react-native';
import { Album, Disc } from '@/types';
import { ApiError } from './api';
import { COVER_ART_URL, MUSICBRAINZ_URL } from './endpoints';

/**
 * Integração com o serviço externo da Etapa 6: MusicBrainz (dados dos
 * álbuns) e Cover Art Archive (capas). Os dois são públicos e não pedem
 * chave nem conta — não há credencial nenhuma no app.
 *
 * Todas as chamadas são GET e passam por `mbGet`, que:
 * - respeita o limite do MusicBrainz (1 requisição por segundo);
 * - manda um User-Agent identificando o app (o MusicBrainz pede isso; no
 *   navegador não dá para trocar o User-Agent, então lá ele não vai);
 * - tenta de novo até 2 vezes quando o servidor responde 503 (ocupado);
 * - transforma qualquer falha em `ApiError` com mensagem em português.
 *
 * O formato completo das respostas está em docs/etapa-06.md.
 * Os endereços (sempre https) ficam em `endpoints.ts` (Etapa 8).
 */
const USER_AGENT = 'Sleeve/0.6 ( https://github.com/paulorocha2012/Sleeve )';
/** Intervalo mínimo entre duas requisições (regra do MusicBrainz: 1 por segundo). */
const MIN_INTERVAL_MS = 1100;
const TIMEOUT_MS = 10000;
/** Espera antes de repetir após um 503: 2 s, depois 4 s. */
const RETRY_DELAY_MS = 2000;
const MAX_RETRIES = 2;

// ---------- formato das respostas (só os campos que o app usa) ----------

interface MbArtistCredit {
  name: string;
  joinphrase?: string;
  artist: { id: string; name: string };
}

interface MbReleaseGroup {
  id: string;
  title: string;
  'primary-type'?: string | null;
  'secondary-types'?: string[];
  'first-release-date'?: string;
  'artist-credit'?: MbArtistCredit[];
  releases?: MbReleaseSummary[];
}

interface MbReleaseSummary {
  id: string;
  status?: string | null;
  date?: string;
  media?: { format?: string | null }[];
}

interface MbSearchResponse {
  count: number;
  'release-groups': MbReleaseGroup[];
}

interface MbRelease {
  id: string;
  media: {
    position: number;
    format?: string | null;
    tracks: { id: string; number: string; title: string; length?: number | null }[];
  }[];
}

// ---------- requisição ----------

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Fila: cada requisição espera a anterior + 1,1 s antes de sair. */
let lastRequestAt = 0;
let queue: Promise<void> = Promise.resolve();

function waitTurn() {
  const turn = queue.then(async () => {
    const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequestAt = Date.now();
  });
  queue = turn;
  return turn;
}

/** Monta "?a=1&b=2" (o URLSearchParams do React Native é incompleto). */
function queryString(params: Record<string, string>) {
  return Object.entries({ ...params, fmt: 'json' })
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
}

async function mbGet<T>(path: string, params: Record<string, string> = {}, attempt = 0): Promise<T> {
  await waitTurn();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${MUSICBRAINZ_URL}${path}?${queryString(params)}`, {
      headers: Platform.OS === 'web' ? { Accept: 'application/json' } : { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('Sem conexão com o MusicBrainz. Confira a internet e tente de novo.', 0);
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 503 && attempt < MAX_RETRIES) {
    // Passou do limite de requisições ou o servidor está cheio: espera e tenta de novo.
    await sleep(RETRY_DELAY_MS * (attempt + 1));
    return mbGet<T>(path, params, attempt + 1);
  }
  if (res.status === 503) throw new ApiError('O MusicBrainz está ocupado agora. Tente de novo em alguns segundos.', 503);
  if (res.status === 400 || res.status === 404) throw new ApiError('Esse álbum não foi encontrado no MusicBrainz.', res.status);
  if (!res.ok) throw new ApiError(`O MusicBrainz respondeu com erro ${res.status}.`, res.status);
  return (await res.json()) as T;
}

// ---------- conversão para os tipos do app ----------

/** Junta os créditos: [{Milton, " & "}, {Lô Borges}] → "Milton Nascimento & Lô Borges". */
function artistName(credits: MbArtistCredit[] = []) {
  return credits.map((c) => c.name + (c.joinphrase ?? '')).join('') || 'Artista desconhecido';
}

function toAlbum(group: MbReleaseGroup): Album {
  const year = parseInt(group['first-release-date']?.slice(0, 4) ?? '', 10);
  return {
    id: group.id,
    title: group.title,
    artist: artistName(group['artist-credit']),
    year: Number.isNaN(year) ? null : year,
    type: group['primary-type'] === 'EP' ? 'EP' : 'Álbum',
  };
}

/** Tira da busca o que confunde num diário de álbuns: discos ao vivo, coletâneas e bootlegs. */
const ONLY_OFFICIAL = 'status:official AND NOT secondarytype:live AND NOT secondarytype:compilation';

const TYPE_FILTER = {
  Todos: '(primarytype:album OR primarytype:ep)',
  Álbum: 'primarytype:album',
  EP: 'primarytype:ep',
} as const;

/** Caracteres especiais da sintaxe de busca (Lucene) viram espaço. */
function cleanText(text: string) {
  return text.replace(/[+\-!(){}[\]^"~*?:\\/&|]/g, ' ').replace(/\s+/g, ' ').trim();
}

// ---------- operações usadas pelas telas ----------

export type TypeFilter = keyof typeof TYPE_FILTER;

/**
 * Busca álbuns/EPs pelo título ou pelo artista.
 * GET /release-group?query=...
 * Título igual ao digitado pesa mais (^4) que só conter as palavras.
 */
export async function searchAlbums(text: string, type: TypeFilter = 'Todos'): Promise<Album[]> {
  const t = cleanText(text);
  if (!t) return [];
  const query =
    `(releasegroup:"${t}"^4 OR artist:"${t}"^2 OR releasegroup:(${t}) OR artist:(${t}))` +
    ` AND ${TYPE_FILTER[type]} AND ${ONLY_OFFICIAL}`;
  const data = await mbGet<MbSearchResponse>('/release-group', { query, limit: '25' });
  return data['release-groups'].map(toAlbum);
}

export interface AlbumDetails {
  album: Album;
  /** Primeiro artista creditado (para "Mais de ..."). */
  mainArtist: { id: string; name: string } | null;
  /** Edição usada para a lista de faixas (ver `pickRelease`). */
  releaseId: string | null;
}

const DIGITAL_OR_CD = ['CD', 'Digital Media'];

/**
 * Um álbum tem várias edições (releases): CD, vinil, fita, relançamentos...
 * Para a lista de faixas escolhe a oficial mais antiga em CD ou digital —
 * vinil e fita numeram as faixas por lado (A1, B1) e às vezes dividem o
 * disco. Se não houver, fica com a oficial mais antiga, ou a primeira.
 */
function pickRelease(releases: MbReleaseSummary[] = []) {
  const official = releases
    .filter((r) => r.status === 'Official')
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  const cdOrDigital = official.find(
    (r) => r.media?.length && r.media.every((m) => DIGITAL_OR_CD.includes(m.format ?? '')),
  );
  return (cdOrDigital ?? official[0] ?? releases[0])?.id ?? null;
}

/** Dados de um álbum. GET /release-group/{id}?inc=artist-credits+releases+media */
export async function getAlbumDetails(albumId: string): Promise<AlbumDetails> {
  const group = await mbGet<MbReleaseGroup>(`/release-group/${albumId}`, { inc: 'artist-credits releases media' });
  const first = group['artist-credit']?.[0];
  return {
    album: toAlbum(group),
    mainArtist: first ? { id: first.artist.id, name: first.artist.name } : null,
    releaseId: pickRelease(group.releases),
  };
}

/** Faixas de uma edição, separadas por disco. GET /release/{id}?inc=recordings */
export async function getTracks(releaseId: string): Promise<Disc[]> {
  const release = await mbGet<MbRelease>(`/release/${releaseId}`, { inc: 'recordings' });
  return release.media
    .filter((m) => m.tracks?.length)
    .map((m) => ({
      position: m.position,
      format: m.format ?? null,
      tracks: m.tracks.map((t) => ({ id: t.id, number: t.number, title: t.title, length: t.length ?? null })),
    }));
}

/**
 * Outros álbuns/EPs do artista, do mais novo para o mais antigo.
 * GET /release-group?query=arid:{artistId} AND ...
 */
export async function getArtistAlbums(artistId: string, exceptId: string): Promise<Album[]> {
  const query = `arid:${artistId} AND ${TYPE_FILTER.Todos} AND ${ONLY_OFFICIAL}`;
  const data = await mbGet<MbSearchResponse>('/release-group', { query, limit: '50' });
  return data['release-groups']
    .map(toAlbum)
    .filter((a) => a.id !== exceptId)
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
    .slice(0, 12);
}

/**
 * Endereço da capa na Cover Art Archive. Não é JSON: o servidor redireciona
 * para o arquivo da imagem (ou responde 404 se o álbum não tem capa).
 */
export function coverUrl(albumId: string, size: 250 | 500 = 250) {
  return `${COVER_ART_URL}/release-group/${albumId}/front-${size}`;
}
