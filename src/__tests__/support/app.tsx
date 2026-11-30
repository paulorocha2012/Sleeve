import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { AccessibilityInfo } from 'react-native';
import { configure, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import App from '../../../App';
import { DEMO } from './fakeNetwork';

// O app espera o MusicBrainz (1 requisição por segundo) e o debounce da busca:
// dá mais tempo para os findBy* antes de desistir.
configure({ asyncUtilTimeout: 10000 });

let announce: jest.SpyInstance;

/** Aparelho "zerado": sem sessão, sem cache, sem escutas. */
export async function resetDevice() {
  await AsyncStorage.clear();
  (SecureStore as unknown as { __reset: () => void }).__reset();
  announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  announce.mockClear();
}

/**
 * Confere que um aviso (toast) foi mostrado. Todo aviso também é anunciado
 * ao leitor de tela; conferir o anúncio não depende dos ~3 s em que o aviso
 * fica visível (num computador lento ele pode sumir antes da conferência).
 */
export async function expectFeedback(text: string | RegExp) {
  await waitFor(() => {
    const said = announce.mock.calls.map(([message]) => String(message));
    expect(said.some((m) => (typeof text === 'string' ? m === text : text.test(m)))).toBe(true);
  });
}

export async function renderApp() {
  await render(<App />);
}

/** Abre o app e entra com a conta (padrão: conta de demonstração). */
export async function renderLoggedIn(user = DEMO) {
  await renderApp();
  await fireEvent.changeText(await screen.findByLabelText('E-mail'), user.email);
  await fireEvent.changeText(screen.getByLabelText('Senha'), user.password);
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
  await screen.findByRole('header', { name: 'Feed' });
}
