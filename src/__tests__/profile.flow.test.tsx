/** Perfil, Configurações e foto de perfil (câmera/galeria com todos os resultados). */
import * as ImagePicker from 'expo-image-picker';
import { Linking } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { installFakeNetwork } from './support/fakeNetwork';
import { expectFeedback, renderLoggedIn, resetDevice } from './support/app';

const picker = ImagePicker as jest.Mocked<typeof ImagePicker>;
const asset = { uri: 'file:///cache/foto.jpg', width: 100, height: 100 } as ImagePicker.ImagePickerAsset;

beforeEach(async () => {
  await resetDevice();
  jest.clearAllMocks();
});

const press = async (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

async function openProfile() {
  installFakeNetwork();
  await renderLoggedIn();
  await fireEvent.press(screen.getByLabelText('Perfil, suas avaliações'));
  await screen.findByRole('header', { name: 'Perfil' });
}

describe('Perfil', () => {
  it('mostra números e filtra a grade', async () => {
    await openProfile();
    expect(screen.getByLabelText('Paulo R., paulo@sleeve.app')).toBeOnTheScreen();
    // "Gostei" começa selecionado; o Paulo só tem uma avaliação "não gostei".
    expect(screen.getByText('Nada em “Gostei”')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: 'Não gostei' }));
    expect(await screen.findByLabelText('OK Computer, de Radiohead. Você não gostou.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: 'Quero ouvir' }));
    expect(await screen.findByLabelText('Caju, de Liniker. Na sua lista Quero ouvir.')).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText('Caju, de Liniker. Na sua lista Quero ouvir.'));
    expect(await screen.findByRole('header', { name: 'Caju' })).toBeOnTheScreen();
  });
});

describe('foto de perfil', () => {
  async function openMenu() {
    await openProfile();
    await press('Adicionar foto de perfil');
    await screen.findByRole('header', { name: 'Foto de perfil' });
  }

  it('escolhe da galeria e a foto passa a valer em todo lugar', async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset] });
    await openMenu();
    await press('Escolher da galeria');
    await expectFeedback('Foto de perfil atualizada');
    expect(screen.getByRole('button', { name: 'Trocar foto de perfil' })).toBeOnTheScreen();

    await press('Trocar foto de perfil');
    await press('Remover foto');
    await expectFeedback('Foto removida');
  });

  it('câmera negada abre o diálogo com "Pedir de novo"', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: true } as never);
    await openMenu();
    await press('Tirar foto');
    expect(await screen.findByRole('header', { name: 'Sem acesso à câmera' })).toBeOnTheScreen();

    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as never);
    picker.launchCameraAsync.mockResolvedValue({ canceled: true, assets: null });
    await press('Pedir de novo');
    // Cancelou a câmera: nada muda e nenhum aviso aparece.
    expect(await screen.findByRole('button', { name: 'Adicionar foto de perfil' })).toBeOnTheScreen();
  });

  it('câmera negada de vez leva aos Ajustes', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false } as never);
    await openMenu();
    await press('Tirar foto');
    expect(await screen.findByRole('button', { name: 'Abrir Ajustes' })).toBeOnTheScreen();
    await press('Abrir Ajustes');
    expect(openSettings).toHaveBeenCalled();
  });

  it('sem câmera no aparelho sugere a galeria', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true, canAskAgain: true } as never);
    picker.launchCameraAsync.mockRejectedValue(new Error('sem câmera'));
    await openMenu();
    await press('Tirar foto');
    await expectFeedback(/A câmera não está disponível/);
  });

  it('erro na galeria mostra a mensagem', async () => {
    picker.launchImageLibraryAsync.mockRejectedValue(new Error('falhou'));
    await openMenu();
    await press('Escolher da galeria');
    await expectFeedback('Não foi possível abrir a galeria.');
  });
});

describe('Configurações', () => {
  async function openSettings() {
    await openProfile();
    await fireEvent.press(screen.getByLabelText('Configurações'));
    await screen.findByRole('header', { name: 'Configurações' });
  }

  it('mostra a conta e o que está salvo no aparelho', async () => {
    await openSettings();
    expect(screen.getByLabelText('Nome: Paulo R.')).toBeOnTheScreen();
    expect(screen.getByLabelText('E-mail: paulo@sleeve.app')).toBeOnTheScreen();
    expect(screen.getByLabelText('Escutas: 7')).toBeOnTheScreen();
  });

  it('apagar meus dados limpa avaliações, escutas e lista', async () => {
    await openSettings();
    await press('Apagar meus dados');
    await press('Apagar tudo');
    await expectFeedback('Seus dados foram apagados');
    expect(screen.getByLabelText('Escutas: 0')).toBeOnTheScreen();
    expect(screen.getByLabelText('Avaliações: 0')).toBeOnTheScreen();
  });

  it('cancelar não sai da conta', async () => {
    await openSettings();
    await press('Sair da conta');
    await press('Cancelar');
    await press('Voltar para o perfil');
    expect(await screen.findByRole('header', { name: 'Perfil' })).toBeOnTheScreen();
  });

  it('foto de perfil também pode ser trocada por aqui', async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset] });
    await openSettings();
    await press('Foto de perfil: sem foto');
    await press('Escolher da galeria');
    expect(await screen.findByRole('button', { name: 'Foto de perfil: com foto' })).toBeOnTheScreen();
  });
});
