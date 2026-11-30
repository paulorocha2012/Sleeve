import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { loadJSON, saveJSON } from '../storage';
import { loadSecureJSON, saveSecureJSON } from '../secureStorage';

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('AsyncStorage (dados comuns)', () => {
  it('grava e lê JSON; chave inexistente devolve o padrão', async () => {
    await saveJSON('k', { a: 1 });
    await expect(loadJSON('k', null)).resolves.toEqual({ a: 1 });
    await expect(loadJSON('nada', [])).resolves.toEqual([]);
  });

  it('JSON corrompido devolve o padrão sem quebrar o app', async () => {
    await AsyncStorage.setItem('k', '{quebrado');
    await expect(loadJSON('k', 'padrão')).resolves.toBe('padrão');
  });

  it('falha ao gravar só avisa', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('cheio'));
    await expect(saveJSON('k', 1)).resolves.toBeUndefined();
    expect(console.warn).toHaveBeenCalled();
  });
});

describe('SecureStore (credenciais)', () => {
  it('grava no SecureStore com acesso só com o aparelho desbloqueado', async () => {
    await saveSecureJSON('sleeve.sessao', { token: 't' });
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('sleeve.sessao', '{"token":"t"}', {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    await expect(loadSecureJSON('sleeve.sessao', null)).resolves.toEqual({ token: 't' });
    expect(await AsyncStorage.getItem('sleeve.sessao')).toBeNull();
  });

  it('null apaga a credencial', async () => {
    await saveSecureJSON('sleeve.sessao', { token: 't' });
    await saveSecureJSON('sleeve.sessao', null);
    await expect(loadSecureJSON('sleeve.sessao', 'vazio')).resolves.toBe('vazio');
  });

  it('erro do Keychain/Keystore vira "sem sessão"', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockRejectedValueOnce(new Error('chave perdida'));
    await expect(loadSecureJSON('sleeve.sessao', null)).resolves.toBeNull();
    (SecureStore.setItemAsync as jest.Mock).mockRejectedValueOnce(new Error('falhou'));
    await expect(saveSecureJSON('sleeve.sessao', { token: 't' })).resolves.toBeUndefined();
  });

  it('no navegador (sem SecureStore) usa o AsyncStorage', async () => {
    const original = Platform.OS;
    Platform.OS = 'web';
    try {
      await saveSecureJSON('sleeve.sessao', { token: 'web' });
      expect(JSON.parse((await AsyncStorage.getItem('sleeve.sessao'))!)).toEqual({ token: 'web' });
      await expect(loadSecureJSON('sleeve.sessao', null)).resolves.toEqual({ token: 'web' });
      await saveSecureJSON('sleeve.sessao', null);
      expect(await AsyncStorage.getItem('sleeve.sessao')).toBeNull();
    } finally {
      Platform.OS = original;
    }
  });
});
