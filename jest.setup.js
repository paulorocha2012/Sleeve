/* Configuração comum a todos os testes do app (Etapa 8). */

// AsyncStorage: o próprio pacote fornece uma versão em memória para testes.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Área segura (notch etc.): versão de teste do próprio pacote.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// SecureStore: Keychain/Keystore não existem no Node — guarda num Map.
jest.mock('expo-secure-store', () => {
  const store = new Map();
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
    getItemAsync: jest.fn(async (key) => (store.has(key) ? store.get(key) : null)),
    setItemAsync: jest.fn(async (key, value) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key) => {
      store.delete(key);
    }),
    __reset: () => store.clear(),
  };
});

// Câmera/galeria e arquivos: cada teste define o que eles respondem.
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  CameraType: { front: 'front', back: 'back' },
}));

// Sistema de arquivos do Expo: só o necessário para a foto de perfil.
jest.mock('expo-file-system', () => {
  class File {
    constructor(...parts) {
      this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
      this.exists = true;
    }
    copySync() {}
    delete() {
      this.exists = false;
    }
  }
  return { File, Paths: { document: { uri: 'file:///documentos' } } };
});

// Ícones: no teste não há fontes; cada ícone vira um texto com o nome dele.
jest.mock('@expo/vector-icons', () => {
  const { Text } = require('react-native');
  const Icon = ({ name }) => require('react').createElement(Text, null, `[${name}]`);
  return { Feather: Icon };
});

// A FlatList (VirtualizedList) do React Native atualiza a lista visível num
// timer interno, fora do controle do teste, e o React avisa "not wrapped in
// act(...)". O aviso é só sobre esse timer interno, não sobre o app: filtramos
// só ele para a saída dos testes ficar legível. Qualquer outro erro aparece.
const originalError = console.error;
console.error = (...args) => {
  const message = String(args[0] ?? '').replace('%s', String(args[1] ?? ''));
  if (message.includes('An update to VirtualizedList inside a test was not wrapped in act')) return;
  originalError(...args);
};
