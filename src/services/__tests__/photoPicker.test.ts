import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { deletePhoto, pickPhoto } from '../photoPicker';

const picker = ImagePicker as jest.Mocked<typeof ImagePicker>;
const asset = (extra = {}) => ({ uri: 'file:///cache/x.jpg', width: 1, height: 1, ...extra }) as ImagePicker.ImagePickerAsset;

beforeEach(() => jest.clearAllMocks());

describe('pickPhoto (recurso nativo)', () => {
  it('câmera: pede permissão e copia a foto para Documentos', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: true } as never);
    picker.launchCameraAsync.mockResolvedValue({ canceled: false, assets: [asset()] });
    const result = await pickPhoto('camera');
    expect(result).toEqual({ status: 'ok', uri: expect.stringMatching(/^file:\/\/\/documentos\/avatar-\d+\.jpg$/) });
  });

  it('câmera negada informa se dá para pedir de novo', async () => {
    picker.requestCameraPermissionsAsync.mockResolvedValue({ granted: false, canAskAgain: false } as never);
    await expect(pickPhoto('camera')).resolves.toEqual({ status: 'denied', canAskAgain: false });
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('galeria não pede permissão; cancelar devolve "canceled"', async () => {
    picker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });
    await expect(pickPhoto('library')).resolves.toEqual({ status: 'canceled' });
    expect(picker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
  });

  describe('no navegador', () => {
    const original = Platform.OS;
    beforeEach(() => {
      Platform.OS = 'web';
    });
    afterEach(() => {
      Platform.OS = original;
    });

    it('guarda o conteúdo em base64', async () => {
      picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset({ base64: 'QUJD', mimeType: 'image/png' })] });
      await expect(pickPhoto('library')).resolves.toEqual({ status: 'ok', uri: 'data:image/png;base64,QUJD' });
    });

    it('recusa imagem grande demais ou sem conteúdo', async () => {
      picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset({ base64: 'a'.repeat(1_500_001) })] });
      await expect(pickPhoto('library')).resolves.toMatchObject({ status: 'error', message: expect.stringMatching(/grande demais/) });
      picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset()] });
      await expect(pickPhoto('library')).resolves.toMatchObject({ status: 'error', message: 'Não foi possível ler a foto.' });
    });

    it('deletePhoto não faz nada', () => {
      expect(() => deletePhoto('data:image/png;base64,QUJD')).not.toThrow();
    });
  });

  it('deletePhoto ignora endereços que não são arquivos', () => {
    expect(() => deletePhoto('https://x/y.jpg')).not.toThrow();
    expect(() => deletePhoto('file:///documentos/avatar-1.jpg')).not.toThrow();
  });
});
