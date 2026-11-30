/**
 * Fluxo principal pelo app inteiro: buscar um álbum, abrir o detalhe
 * (MusicBrainz), registrar escuta, Quero ouvir, publicar, editar e apagar
 * avaliação, e rascunho.
 */
import { fireEvent, screen, within } from '@testing-library/react-native';
import { IN_RAINBOWS, installFakeNetwork, OK_COMPUTER } from './support/fakeNetwork';
import { expectFeedback, renderLoggedIn, resetDevice } from './support/app';

beforeEach(resetDevice);

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = async (name: string | RegExp) => fireEvent.press(button(name));

/** Busca "rainbows" e abre o detalhe, esperando tudo carregar (faixas e "Mais de"). */
async function openInRainbows() {
  await fireEvent.press(screen.getByLabelText('Buscar álbuns e EPs'));
  await fireEvent.changeText(await screen.findByLabelText('Buscar álbum ou artista'), 'rainbows');
  expect(await screen.findByText('1 resultado no MusicBrainz')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('In Rainbows, Álbum de Radiohead, 2007'));
  expect(await screen.findByLabelText('Faixa 2: Bodysnatchers, 4:02')).toBeOnTheScreen();
  expect(await screen.findByLabelText('OK Computer, Álbum, 1997')).toBeOnTheScreen();
}

describe('detalhe do álbum', () => {
  it('mostra dados, faixas e avaliações de outras pessoas', async () => {
    installFakeNetwork();
    await renderLoggedIn();
    await openInRainbows();

    expect(screen.getByRole('header', { name: 'In Rainbows' })).toBeOnTheScreen();
    expect(screen.getByText('Radiohead · 2007 · Álbum')).toBeOnTheScreen();
    expect(screen.getByText('3 faixas · 8 min')).toBeOnTheScreen();
    expect(screen.getByLabelText(/Avaliação de Marina S\.: gostei/)).toBeOnTheScreen();
    expect(screen.getByLabelText('1 avaliações: 1 gostei, 0 não gostei')).toBeOnTheScreen();
  });

  it('registra escuta, guarda em Quero ouvir e remove a escuta', async () => {
    installFakeNetwork();
    await renderLoggedIn();
    await openInRainbows();

    await press('Quero ouvir');
    await expectFeedback('Guardado em Quero ouvir');
    expect(button('Na sua lista')).toBeOnTheScreen();

    // A conta de demonstração já tem 2 escutas desse álbum (dados de exemplo).
    expect(screen.getByText(/^Ouvido 2 vezes\./)).toBeOnTheScreen();
    await press('Ouvi hoje');
    await expectFeedback('Escuta registrada');
    // Quem ouviu sai da lista Quero ouvir.
    expect(button('Quero ouvir')).toBeOnTheScreen();
    expect(screen.getByText(/^Ouvido 3 vezes\./)).toBeOnTheScreen();

    // Mais uma escuta e Quero ouvir de novo: 5 eventos na linha do tempo,
    // passa do limite de 4 e aparece "Mostrar tudo".
    await press('Ouvi hoje');
    await press('Quero ouvir');
    await press('Mostrar tudo (5)');
    await press('Mostrar menos');
    await press('Na sua lista');
    await expectFeedback('Removido de Quero ouvir');

    await fireEvent.press(screen.getAllByLabelText(/^Remover: Ouviu de novo/)[0]);
    await press('Remover');
    await expectFeedback('Escuta removida');
    expect(screen.getByText(/^Ouvido 3 vezes\./)).toBeOnTheScreen();
  });

  it('abre outro álbum do artista', async () => {
    installFakeNetwork();
    await renderLoggedIn();
    await openInRainbows();
    await fireEvent.press(screen.getByLabelText('OK Computer, Álbum, 1997'));
    expect(await screen.findByRole('header', { name: 'OK Computer' })).toBeOnTheScreen();
    // Sua avaliação antiga desse álbum aparece com Editar/Apagar.
    expect(await screen.findByText('Paulo R. (você)')).toBeOnTheScreen();
    expect(await screen.findByLabelText('In Rainbows, Álbum, 2007')).toBeOnTheScreen();
  });

  it('MusicBrainz fora do ar: erro com "Tentar de novo"', async () => {
    const net = installFakeNetwork({ musicbrainzDown: true });
    await renderLoggedIn();
    // Abre pelo Feed: o cabeçalho aparece com os dados que vieram do backend.
    await fireEvent.press(screen.getByLabelText(/^In Rainbows, de Radiohead/));
    expect((await screen.findAllByText(/Sem conexão com o MusicBrainz/)).length).toBeGreaterThan(0);

    net.options.musicbrainzDown = false;
    await fireEvent.press(screen.getAllByRole('button', { name: 'Tentar de novo' })[0]);
    expect(await screen.findByLabelText('Faixa 1: 15 Step, 3:57')).toBeOnTheScreen();
    expect(await screen.findByLabelText('OK Computer, Álbum, 1997')).toBeOnTheScreen();
  });
});

describe('avaliação', () => {
  it('publica uma avaliação nova (veredito + crítica)', async () => {
    const net = installFakeNetwork();
    await renderLoggedIn();
    await openInRainbows();
    await press('Avaliar este álbum');

    expect(await screen.findByRole('header', { name: 'Nova avaliação' })).toBeOnTheScreen();
    expect(screen.getByText('Escolha gostei ou não gostei e escreva sua crítica.')).toBeOnTheScreen();
    expect(button('Publicar')).toBeDisabled();

    await fireEvent.press(screen.getByRole('radio', { name: 'Gostei' }));
    expect(screen.getByText('Falta escrever sua crítica.')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Sua crítica'), 'Melhor do Radiohead.');
    await press('Publicar');

    await expectFeedback('Avaliação publicada');
    expect(await screen.findByText('Paulo R. (você)')).toBeOnTheScreen();
    const sent = net.calls.find((c) => c.method === 'POST' && c.url.endsWith('/reviews'));
    expect(sent?.body).toEqual({ album: IN_RAINBOWS, verdict: 'gostei', text: 'Melhor do Radiohead.' });
  });

  it('servidor fora do ar ao publicar: mantém o texto e mostra o erro', async () => {
    const net = installFakeNetwork();
    await renderLoggedIn();
    await openInRainbows();
    await press('Avaliar este álbum');
    await fireEvent.press(await screen.findByRole('radio', { name: 'Não gostei' }));
    await fireEvent.changeText(screen.getByLabelText('Sua crítica'), 'Não curti.');
    net.options.backendDown = true;
    await press('Publicar');

    await expectFeedback(/Não foi possível falar com o servidor/);
    expect(screen.getByDisplayValue('Não curti.')).toBeOnTheScreen();
  });

  it('guarda rascunho ao sair e recupera depois', async () => {
    installFakeNetwork();
    await renderLoggedIn();
    await openInRainbows();
    await press('Avaliar este álbum');
    await fireEvent.changeText(await screen.findByLabelText('Sua crítica'), 'Pensando ainda');
    await press('Cancelar');

    expect(await screen.findByRole('header', { name: 'Sair da avaliação?' })).toBeOnTheScreen();
    await press('Guardar rascunho');
    await expectFeedback('Rascunho guardado');

    await press('Continuar rascunho');
    expect(await screen.findByDisplayValue('Pensando ainda')).toBeOnTheScreen();
    expect(screen.getByText(/^Rascunho de .* recuperado\.$/)).toBeOnTheScreen();

    await press('Cancelar');
    await press('Descartar');
    await expectFeedback('Avaliação descartada');
    expect(button('Avaliar este álbum')).toBeOnTheScreen();
  });

  it('edita e apaga a própria avaliação', async () => {
    const net = installFakeNetwork();
    await renderLoggedIn();
    // A avaliação de OK Computer é do Paulo: abre pelo Feed.
    await fireEvent.press(screen.getByLabelText(/^OK Computer, de Radiohead/));
    // Espera a última consulta ao MusicBrainz (outros discos do artista) terminar.
    expect(await screen.findByLabelText('In Rainbows, Álbum, 2007')).toBeOnTheScreen();
    // O botão do rodapé e o "Editar" do cartão levam à mesma tela.
    await fireEvent.press((await screen.findAllByRole('button', { name: 'Editar sua avaliação' }))[0]);

    expect(await screen.findByRole('header', { name: 'Editar avaliação' })).toBeOnTheScreen();
    expect(screen.getByText('Nada mudou ainda.')).toBeOnTheScreen();
    expect(screen.getByText(/^Publicada em .*, editada em/)).toBeOnTheScreen();

    // Mudou e tentou sair: pergunta se descarta.
    await fireEvent.press(screen.getByRole('radio', { name: 'Gostei' }));
    await press('Cancelar');
    await press('Continuar editando');
    await press('Salvar');
    // Voltou ao detalhe com o cartão já atualizado (e o servidor também).
    expect(await screen.findByLabelText(/^Sua avaliação: gostei/)).toBeOnTheScreen();
    expect(net.reviews.find((r) => r.albumId === OK_COMPUTER.id)?.verdict).toBe('gostei');
    await press('Apagar sua avaliação');
    expect(screen.getByRole('header', { name: 'Apagar sua avaliação?' })).toBeOnTheScreen();
    const dialogButtons = screen.getAllByRole('button', { name: 'Apagar' });
    await fireEvent.press(dialogButtons[dialogButtons.length - 1]);
    await expectFeedback('Avaliação apagada');
    expect(net.reviews.some((r) => r.albumId === OK_COMPUTER.id)).toBe(false);
  });

  it('descartar alterações da edição volta sem salvar', async () => {
    installFakeNetwork();
    await renderLoggedIn();
    await fireEvent.press(screen.getByLabelText(/^OK Computer, de Radiohead/));
    // Espera a última consulta ao MusicBrainz (outros discos do artista) terminar.
    expect(await screen.findByLabelText('In Rainbows, Álbum, 2007')).toBeOnTheScreen();
    // O botão do rodapé e o "Editar" do cartão levam à mesma tela.
    await fireEvent.press((await screen.findAllByRole('button', { name: 'Editar sua avaliação' }))[0]);
    await fireEvent.changeText(await screen.findByLabelText('Sua crítica'), 'Texto novo');
    await fireEvent.press(screen.getByLabelText('Fechar'));
    await press('Descartar alterações');
    await expectFeedback('Alterações descartadas');
    expect(within(screen.getByLabelText(/^Sua avaliação: não gostei/)).getByText('Não me pegou dessa vez.')).toBeOnTheScreen();
  });
});
