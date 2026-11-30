/** Aba Buscar: estados da busca no MusicBrainz (vazio, carregando, resultado, sem resultado, erro). */
import { fireEvent, screen } from '@testing-library/react-native';
import { installFakeNetwork } from './support/fakeNetwork';
import { renderLoggedIn, resetDevice } from './support/app';

beforeEach(resetDevice);

async function openSearch() {
  await renderLoggedIn();
  await fireEvent.press(screen.getByLabelText('Buscar álbuns e EPs'));
  return screen.findByLabelText('Buscar álbum ou artista');
}

it('começa pedindo pelo menos 2 letras', async () => {
  installFakeNetwork();
  const input = await openSearch();
  expect(screen.getByText('Busque um álbum ou EP')).toBeOnTheScreen();
  await fireEvent.changeText(input, 'r');
  expect(screen.getByText('Busque um álbum ou EP')).toBeOnTheScreen();
});

it('filtra por tipo e manda o filtro para o MusicBrainz', async () => {
  const net = installFakeNetwork();
  const input = await openSearch();
  await fireEvent.press(screen.getByRole('radio', { name: 'EP' }));
  await fireEvent.changeText(input, 'radiohead');
  expect(await screen.findByText('1 resultado no MusicBrainz')).toBeOnTheScreen();
  const search = net.calls.find((c) => c.url.includes('/release-group?'));
  expect(decodeURIComponent(search!.url)).toContain('primarytype:ep');
  expect(search!.url.startsWith('https://')).toBe(true);
});

it('sem resultado oferece limpar busca e filtros', async () => {
  installFakeNetwork({ emptySearch: true });
  const input = await openSearch();
  await fireEvent.press(screen.getByRole('radio', { name: 'Álbum' }));
  await fireEvent.changeText(input, 'xyzxyz');
  expect(await screen.findByText('Nada encontrado')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Limpar busca e filtros' }));
  expect(await screen.findByText('Busque um álbum ou EP')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Todos' })).toBeChecked();
});

it('erro de conexão tem "Tentar de novo"', async () => {
  const net = installFakeNetwork({ musicbrainzDown: true });
  const input = await openSearch();
  await fireEvent.changeText(input, 'rainbows');
  expect(await screen.findByText('Não foi possível buscar')).toBeOnTheScreen();
  net.options.musicbrainzDown = false;
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
  expect(await screen.findByText('1 resultado no MusicBrainz')).toBeOnTheScreen();
});

it('o × limpa o texto digitado', async () => {
  installFakeNetwork();
  const input = await openSearch();
  await fireEvent.changeText(input, 'rainbows');
  await fireEvent.press(screen.getByLabelText('Limpar busca'));
  expect(screen.getByLabelText('Buscar álbum ou artista')).toHaveDisplayValue('');
});
