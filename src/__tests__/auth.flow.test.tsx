/**
 * Fluxo de conta pelo app inteiro: login, cadastro, sessão guardada com
 * segurança, sessão vencida e saída. Usa a rede falsa (support/fakeNetwork).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { fireEvent, screen } from '@testing-library/react-native';
import { DEMO, installFakeNetwork, MARINA, TOKEN } from './support/fakeNetwork';
import { expectFeedback, renderApp, renderLoggedIn, resetDevice } from './support/app';

beforeEach(resetDevice);

const press = async (name: string) => fireEvent.press(screen.getByRole('button', { name }));

describe('login', () => {
  it('mostra os erros dos campos sem chamar o servidor', async () => {
    const net = installFakeNetwork();
    await renderApp();
    await fireEvent.press(await screen.findByRole('button', { name: 'Entrar' }));

    expect(screen.getByText('Informe seu e-mail.')).toBeOnTheScreen();
    expect(screen.getByText('Informe sua senha.')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('E-mail'), 'sem-arroba');
    await press('Entrar');
    expect(screen.getByText(/Esse e-mail não parece válido/)).toBeOnTheScreen();
    expect(net.calls.filter((c) => c.url.includes('/auth/'))).toHaveLength(0);
  });

  it('senha errada aparece embaixo do campo Senha', async () => {
    installFakeNetwork();
    await renderApp();
    await fireEvent.changeText(await screen.findByLabelText('E-mail'), DEMO.email);
    await fireEvent.changeText(screen.getByLabelText('Senha'), 'errada');
    await press('Entrar');
    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeOnTheScreen();
  });

  it('sem conexão com o servidor mostra um aviso', async () => {
    installFakeNetwork({ backendDown: true });
    await renderApp();
    await fireEvent.changeText(await screen.findByLabelText('E-mail'), DEMO.email);
    await fireEvent.changeText(screen.getByLabelText('Senha'), DEMO.password);
    await press('Entrar');
    await expectFeedback(/Não foi possível falar com o servidor/);
  });

  it('entra, guarda a sessão no SecureStore e NÃO no AsyncStorage', async () => {
    installFakeNetwork();
    await renderLoggedIn();

    await expectFeedback('Bem-vindo de volta, Paulo!');
    const saved = await SecureStore.getItemAsync('sleeve.sessao');
    expect(JSON.parse(saved!)).toMatchObject({ token: TOKEN, user: { email: DEMO.email } });

    const everything = await AsyncStorage.multiGet(await AsyncStorage.getAllKeys());
    expect(JSON.stringify(everything)).not.toContain(TOKEN);
  });

  it('manda o token no cabeçalho Authorization das rotas protegidas', async () => {
    const net = installFakeNetwork();
    await renderLoggedIn();
    await fireEvent.press(screen.getByLabelText('Perfil, suas avaliações'));
    await fireEvent.press(await screen.findByLabelText('Configurações'));
    await press('Sair da conta');
    await press('Sair');

    const logout = net.calls.find((c) => c.url.endsWith('/auth/logout'));
    expect(logout?.headers).toMatchObject({ Authorization: `Bearer ${TOKEN}` });
    await expectFeedback('Você saiu da conta');
    expect(await SecureStore.getItemAsync('sleeve.sessao')).toBeNull();
  });
});

describe('sessão guardada', () => {
  it('abre direto no Feed quando já existe sessão no SecureStore', async () => {
    installFakeNetwork();
    await SecureStore.setItemAsync('sleeve.sessao', JSON.stringify({ user: { id: 'u1', name: DEMO.name, email: DEMO.email }, token: TOKEN }));
    await renderApp();
    expect(await screen.findByRole('header', { name: 'Feed' })).toBeOnTheScreen();
  });

  it('move a sessão antiga do AsyncStorage (Etapas 5–7) para o SecureStore', async () => {
    installFakeNetwork();
    const old = { user: { id: 'u1', name: DEMO.name, email: DEMO.email }, token: TOKEN };
    await AsyncStorage.setItem('sleeve:sessao', JSON.stringify(old));
    await renderApp();

    expect(await screen.findByRole('header', { name: 'Feed' })).toBeOnTheScreen();
    expect(JSON.parse((await SecureStore.getItemAsync('sleeve.sessao'))!)).toEqual(old);
    expect(await AsyncStorage.getItem('sleeve:sessao')).toBeNull();
  });

  it('descarta sessão antiga sem token (Etapa 4) e pede login', async () => {
    installFakeNetwork();
    await AsyncStorage.setItem('sleeve:sessao', JSON.stringify({ name: 'Paulo', email: DEMO.email }));
    await renderApp();
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeOnTheScreen();
    expect(await AsyncStorage.getItem('sleeve:sessao')).toBeNull();
  });

  it('token recusado pelo servidor (vencido) desloga e volta ao login', async () => {
    const net = installFakeNetwork();
    await renderLoggedIn();
    net.options.expiredToken = true;

    await fireEvent.press(screen.getByLabelText('Perfil, suas avaliações'));
    await fireEvent.press(await screen.findByLabelText('Configurações'));
    await press('Apagar meus dados');
    await press('Apagar tudo');

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeOnTheScreen();
    expect(await SecureStore.getItemAsync('sleeve.sessao')).toBeNull();
  });
});

describe('cadastro', () => {
  async function openSignUp() {
    await renderApp();
    await fireEvent.press(await screen.findByRole('link', { name: 'Criar conta' }));
    await screen.findByRole('header', { name: 'Criar conta' });
  }

  it('valida todos os campos', async () => {
    installFakeNetwork();
    await openSignUp();
    await fireEvent.changeText(screen.getByLabelText('Senha'), '123');
    await fireEvent.changeText(screen.getByLabelText('Confirmar senha'), '1234');
    await press('Criar conta');

    expect(screen.getByText('Informe seu nome (pelo menos 2 letras).')).toBeOnTheScreen();
    expect(screen.getByText('Informe seu e-mail.')).toBeOnTheScreen();
    expect(screen.getByText('A senha precisa ter pelo menos 6 caracteres.')).toBeOnTheScreen();
    expect(screen.getByText('As senhas não são iguais.')).toBeOnTheScreen();
  });

  async function fill(email: string) {
    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Ana Lima');
    await fireEvent.changeText(screen.getByLabelText('E-mail'), email);
    await fireEvent.changeText(screen.getByLabelText('Senha'), 'abcdef');
    await fireEvent.changeText(screen.getByLabelText('Confirmar senha'), 'abcdef');
    await press('Criar conta');
  }

  it('e-mail já usado aparece no campo E-mail', async () => {
    installFakeNetwork();
    await openSignUp();
    await fill(MARINA.email);
    expect(await screen.findByText('Já existe uma conta com esse e-mail.')).toBeOnTheScreen();
  });

  it('cria a conta e entra no app', async () => {
    installFakeNetwork();
    await openSignUp();
    await fill('ana@email.com');
    await expectFeedback('Conta criada! Bem-vindo(a), Ana.');
    expect(await screen.findByRole('header', { name: 'Feed' })).toBeOnTheScreen();
  });

  it('erro de rede no cadastro vira aviso', async () => {
    installFakeNetwork({ backendDown: true });
    await openSignUp();
    await fill('ana@email.com');
    await expectFeedback(/Não foi possível falar com o servidor/);
  });

  it('"Já tenho conta" volta ao login', async () => {
    installFakeNetwork();
    await openSignUp();
    await press('Já tenho conta');
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeOnTheScreen();
  });
});
