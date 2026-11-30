import { coverUrl, getAlbumDetails, getArtistAlbums, getTracks, searchAlbums } from '../musicbrainz';

// A fila do MusicBrainz espera 1,1 s entre requisições: relógio falso para o teste não esperar de verdade.
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const json = (status: number, body: unknown = {}) => ({ ok: status < 400, status, json: async () => body });

async function run<T>(promise: Promise<T>) {
  const settled = promise.then((v) => ({ v }), (e) => ({ e }));
  await jest.runAllTimersAsync();
  const result: { v?: T; e?: unknown } = await settled;
  if ('e' in result) throw result.e;
  return result.v as T;
}

const group = {
  id: 'g1',
  title: 'Clube da Esquina',
  'primary-type': 'Album',
  'first-release-date': '1972-03',
  'artist-credit': [
    { name: 'Milton Nascimento', joinphrase: ' & ', artist: { id: 'a1', name: 'Milton Nascimento' } },
    { name: 'Lô Borges', artist: { id: 'a2', name: 'Lô Borges' } },
  ],
  releases: [
    { id: 'vinil', status: 'Official', date: '1972', media: [{ format: '12" Vinyl' }] },
    { id: 'cd', status: 'Official', date: '1995', media: [{ format: 'CD' }] },
    { id: 'bootleg', status: 'Bootleg', date: '1970', media: [{ format: 'CD' }] },
  ],
};

describe('MusicBrainz', () => {
  it('busca com https, junta os créditos do artista e lê o ano', async () => {
    global.fetch = jest.fn(async () => json(200, { count: 1, 'release-groups': [group] })) as never;
    const [album] = await run(searchAlbums('clube "da" esquina', 'Álbum'));
    expect(album).toEqual({ id: 'g1', title: 'Clube da Esquina', artist: 'Milton Nascimento & Lô Borges', year: 1972, type: 'Álbum' });
    const url = decodeURIComponent((global.fetch as jest.Mock).mock.calls[0][0]);
    expect(url.startsWith('https://musicbrainz.org/ws/2/release-group?')).toBe(true);
    expect(url).not.toContain('"da"'); // aspas do usuário viram espaço (sintaxe de busca)
  });

  it('texto vazio nem chama a rede', async () => {
    global.fetch = jest.fn() as never;
    await expect(searchAlbums('  ?? ')).resolves.toEqual([]);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('detalhe escolhe a edição oficial em CD e o primeiro artista', async () => {
    global.fetch = jest.fn(async () => json(200, group)) as never;
    const details = await run(getAlbumDetails('g1'));
    expect(details.releaseId).toBe('cd');
    expect(details.mainArtist).toEqual({ id: 'a1', name: 'Milton Nascimento' });
  });

  it('sem edição em CD fica com a oficial mais antiga; sem créditos, "Artista desconhecido"', async () => {
    const onlyVinyl = { ...group, 'artist-credit': [], 'first-release-date': '', 'primary-type': 'EP', releases: [group.releases[0]] };
    global.fetch = jest.fn(async () => json(200, onlyVinyl)) as never;
    const details = await run(getAlbumDetails('g1'));
    expect(details).toMatchObject({ releaseId: 'vinil', mainArtist: null, album: { artist: 'Artista desconhecido', year: null, type: 'EP' } });
  });

  it('faixas separadas por disco, sem discos vazios', async () => {
    global.fetch = jest.fn(async () =>
      json(200, { id: 'cd', media: [{ position: 1, format: 'CD', tracks: [{ id: 't', number: '1', title: 'Tudo', length: 1000 }] }, { position: 2, tracks: [] }] }),
    ) as never;
    const discs = await run(getTracks('cd'));
    expect(discs).toEqual([{ position: 1, format: 'CD', tracks: [{ id: 't', number: '1', title: 'Tudo', length: 1000 }] }]);
  });

  it('outros álbuns do artista: sem o atual, do mais novo para o mais antigo', async () => {
    const old = { ...group, id: 'old', 'first-release-date': '1970' };
    const recent = { ...group, id: 'new', 'first-release-date': '1990' };
    global.fetch = jest.fn(async () => json(200, { count: 3, 'release-groups': [old, group, recent] })) as never;
    const albums = await run(getArtistAlbums('a1', 'g1'));
    expect(albums.map((a) => a.id)).toEqual(['new', 'old']);
  });

  it('503 tenta de novo e depois desiste com mensagem clara', async () => {
    global.fetch = jest.fn(async () => json(503)) as never;
    await expect(run(getTracks('x'))).rejects.toThrow('O MusicBrainz está ocupado agora');
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  it('404 e outros erros viram mensagens em português', async () => {
    global.fetch = jest.fn(async () => json(404)) as never;
    await expect(run(getTracks('x'))).rejects.toThrow('não foi encontrado');
    global.fetch = jest.fn(async () => json(500)) as never;
    await expect(run(getTracks('x'))).rejects.toThrow('erro 500');
  });

  it('capa vem da Cover Art Archive, em https', () => {
    expect(coverUrl('g1', 500)).toBe('https://coverartarchive.org/release-group/g1/front-500');
  });
});
