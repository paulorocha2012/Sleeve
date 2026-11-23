import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';

/**
 * Recurso nativo da Etapa 7: câmera e galeria do aparelho (expo-image-picker).
 *
 * As telas não chamam o expo-image-picker direto: passam por `pickPhoto`, que
 * devolve sempre um destes resultados — assim cada falha tem um tratamento.
 */
export type PhotoSource = 'camera' | 'library';

export type PickResult =
  | { status: 'ok'; uri: string }
  /** A pessoa fechou a câmera/galeria sem escolher nada. */
  | { status: 'canceled' }
  /** Permissão da câmera negada. `canAskAgain = false`: só liberando nos Ajustes. */
  | { status: 'denied'; canAskAgain: boolean }
  /** O aparelho não tem câmera (simulador) ou ela não abriu. */
  | { status: 'unavailable' }
  | { status: 'error'; message: string };

/** Foto quadrada e comprimida: é só um avatar. */
const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.5,
  // No navegador o arquivo escolhido some ao recarregar; lá guardamos o conteúdo (base64).
  base64: Platform.OS === 'web',
};

/** Limite para guardar a foto no navegador (o localStorage tem ~5 MB). */
const WEB_MAX_BASE64 = 1_500_000;

export async function pickPhoto(source: PhotoSource): Promise<PickResult> {
  let result: ImagePicker.ImagePickerResult;

  if (source === 'camera') {
    // 1. Câmera: precisa de permissão. Na 1ª vez o sistema mostra o pedido.
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { status: 'denied', canAskAgain: permission.canAskAgain };
    }
    try {
      result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
    } catch {
      // Ex.: simulador do iOS, que não tem câmera.
      return { status: 'unavailable' };
    }
  } else {
    // 2. Galeria: o seletor do sistema (iOS 14+ / Android 13+) não pede
    // permissão — o app só recebe a foto que a pessoa escolheu.
    try {
      result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    } catch {
      return { status: 'error', message: 'Não foi possível abrir a galeria.' };
    }
  }

  if (result.canceled || !result.assets?.length) return { status: 'canceled' };

  try {
    return { status: 'ok', uri: keepPhoto(result.assets[0]) };
  } catch (error) {
    return { status: 'error', message: error instanceof Error ? error.message : 'Não foi possível salvar a foto.' };
  }
}

/**
 * O arquivo que a câmera/galeria devolve fica numa pasta temporária (cache),
 * que o sistema pode limpar. Por isso copiamos para a pasta de documentos do
 * app, que só some se o app for desinstalado.
 */
function keepPhoto(asset: ImagePicker.ImagePickerAsset): string {
  if (Platform.OS === 'web') {
    if (!asset.base64) throw new Error('Não foi possível ler a foto.');
    if (asset.base64.length > WEB_MAX_BASE64) throw new Error('Essa imagem é grande demais. Escolha uma menor.');
    return `data:${asset.mimeType ?? 'image/jpeg'};base64,${asset.base64}`;
  }
  // Nome novo a cada troca: se repetisse o nome, o <Image> mostraria a foto antiga (cache).
  const destination = new File(Paths.document, `avatar-${Date.now()}.jpg`);
  new File(asset.uri).copySync(destination);
  return destination.uri;
}

/** Apaga do aparelho uma foto que não é mais usada. Se falhar, não tem problema. */
export function deletePhoto(uri: string) {
  if (Platform.OS === 'web' || !uri.startsWith('file:')) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Arquivo já não existia.
  }
}
