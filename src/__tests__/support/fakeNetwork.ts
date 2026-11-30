/**
 * Rede falsa para os testes do app (Etapa 8).
 *
 * Troca o `fetch` global por uma função que responde como o backend do
 * Sleeve e como o MusicBrainz responderiam — assim os testes rodam sem
 * internet, sem servidor ligado e sempre com as mesmas respostas.
 */
import type { Album, Review } from '@/types';

export const IN_RAINBOWS: Album = {
  id: '6e335887-60ba-38f0-95af-fae7774336bf',
  title: 'In Rainbows',
  artist: 'Radiohead',
  year: 2007,
  type: 'Álbum',
};

export const OK_COMPUTER: Album = {
  id: 'b1392450-e666-3926-a536-22c65f834433',
  title: 'OK Computer',
  artist: 'Radiohead',
  year: 1997,
  type: 'Álbum',
};

export const DEMO = { id: 'u1', name: 'Paulo R.', email: 'paulo@sleeve.app', password: 'senha-teste' };
export const MARINA = { id: 'u2', name: 'Marina S.', email: 'marina@sleeve.app', password: 'senha-teste' };
export const TOKEN = 'a'.repeat(64);

interface FakeOptions {
  /** Backend fora do ar (fetch falha). */
  backendDown?: boolean;
  /** MusicBrainz fora do ar. */
  musicbrainzDown?: boolean;
  /** Busca sem resultados. */
  emptySearch?: boolean;
  /** O servidor recusa o token (sessão vencida). */
  expiredToken?: boolean;
}

export interface FakeNetwork {
  reviews: Review[];
  calls: { method: string; url: string; body?: unknown; headers?: Record<string, string> }[];
  options: FakeOptions;
}

const response = (status: number, body?: unknown) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }) as Response;

const mbGroup = (album: Album) => ({
  id: album.id,
  title: album.title,
  'primary-type': album.type === 'EP' ? 'EP' : 'Album',
  'first-release-date': `${album.year}-10-10`,
  'artist-credit': [{ name: album.artist, artist: { id: 'artist-radiohead', name: album.artist } }],
  releases: [
    { id: 'rel-vinil', status: 'Official', date: '2007-12-03', media: [{ format: '12" Vinyl' }] },
    { id: 'rel-cd', status: 'Official', date: '2008-01-01', media: [{ format: 'CD' }] },
  ],
});

export function seedReviews(): Review[] {
  return [
    {
      id: 'r1', albumId: IN_RAINBOWS.id, album: IN_RAINBOWS, userId: MARINA.id, author: MARINA.name,
      verdict: 'gostei', text: 'Atmosférico do começo ao fim.', createdAt: '2026-10-01T10:00:00.000Z',
    },
    {
      id: 'r2', albumId: OK_COMPUTER.id, album: OK_COMPUTER, userId: DEMO.id, author: DEMO.name,
      verdict: 'nao_gostei', text: 'Não me pegou dessa vez.', createdAt: '2026-09-01T10:00:00.000Z',
      updatedAt: '2026-09-02T10:00:00.000Z',
    },
  ];
}

export function installFakeNetwork(options: FakeOptions = {}): FakeNetwork {
  const net: FakeNetwork = { reviews: seedReviews(), calls: [], options };
  let nextId = 100;

  const backend = (method: string, path: string, body: any, auth?: string) => {
    if (net.options.backendDown) throw new TypeError('Network request failed');
    const logged = auth === `Bearer ${TOKEN}` && !net.options.expiredToken;
    const needAuth = () => response(401, { error: 'Sua sessão expirou. Entre de novo.' });

    if (method === 'POST' && path === '/auth/login') {
      const user = [DEMO, MARINA].find((u) => u.email === body.email && u.password === body.password);
      if (!user) return response(401, { error: 'E-mail ou senha incorretos.' });
      return response(200, { user: { id: user.id, name: user.name, email: user.email }, token: TOKEN });
    }
    if (method === 'POST' && path === '/auth/signup') {
      if ([DEMO, MARINA].some((u) => u.email === body.email)) return response(409, { error: 'Já existe uma conta com esse e-mail.' });
      return response(201, { user: { id: 'u9', name: body.name, email: body.email }, token: TOKEN });
    }
    if (method === 'POST' && path === '/auth/logout') return response(204);
    if (method === 'GET' && path === '/reviews') return response(200, net.reviews);
    if (!logged) return needAuth();

    if (method === 'POST' && path === '/reviews') {
      const review: Review = {
        id: `r${nextId++}`, albumId: body.album.id, album: body.album, userId: DEMO.id, author: DEMO.name,
        verdict: body.verdict, text: body.text, createdAt: new Date().toISOString(),
      };
      net.reviews = [review, ...net.reviews];
      return response(201, review);
    }
    if (method === 'DELETE' && path === '/reviews/mine') {
      net.reviews = net.reviews.filter((r) => r.userId !== DEMO.id);
      return response(204);
    }
    const match = /^\/reviews\/(.+)$/.exec(path);
    if (match) {
      const review = net.reviews.find((r) => r.id === match[1]);
      if (!review) return response(404, { error: 'Essa avaliação não existe mais.' });
      if (method === 'PUT') {
        Object.assign(review, { verdict: body.verdict, text: body.text, updatedAt: new Date().toISOString() });
        return response(200, { ...review });
      }
      if (method === 'DELETE') {
        net.reviews = net.reviews.filter((r) => r.id !== review.id);
        return response(204);
      }
    }
    return response(404, { error: 'Rota não encontrada.' });
  };

  const musicbrainz = (url: URL) => {
    if (net.options.musicbrainzDown) throw new TypeError('Network request failed');
    const path = url.pathname.replace('/ws/2', '');
    if (path === '/release-group') {
      const query = url.searchParams.get('query') ?? '';
      if (net.options.emptySearch) return response(200, { count: 0, 'release-groups': [] });
      if (query.startsWith('arid:')) return response(200, { count: 2, 'release-groups': [mbGroup(OK_COMPUTER), mbGroup(IN_RAINBOWS)] });
      return response(200, { count: 1, 'release-groups': [mbGroup(IN_RAINBOWS)] });
    }
    if (path.startsWith('/release-group/')) {
      const id = path.split('/')[2];
      const album = [IN_RAINBOWS, OK_COMPUTER].find((a) => a.id === id);
      return album ? response(200, mbGroup(album)) : response(404, {});
    }
    if (path.startsWith('/release/')) {
      return response(200, {
        id: 'rel-cd',
        media: [
          {
            position: 1,
            format: 'CD',
            tracks: [
              { id: 't1', number: '1', title: '15 Step', length: 237000 },
              { id: 't2', number: '2', title: 'Bodysnatchers', length: 242000 },
              { id: 't3', number: '3', title: 'Nude', length: null },
            ],
          },
        ],
      });
    }
    return response(404, {});
  };

  global.fetch = jest.fn(async (input: any, init: any = {}) => {
    const url = new URL(String(input));
    const method = init.method ?? 'GET';
    const body = init.body ? JSON.parse(init.body) : undefined;
    net.calls.push({ method, url: String(input), body, headers: init.headers });
    if (url.hostname === 'musicbrainz.org') return musicbrainz(url);
    return backend(method, url.pathname, body, init.headers?.Authorization);
  }) as unknown as typeof fetch;

  return net;
}
