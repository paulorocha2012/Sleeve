import { COVER_ART_URL, insecureUrlError, isHttps, MUSICBRAINZ_URL, resolveApiUrl } from '../endpoints';

describe('comunicação segura', () => {
  it('serviços externos usam https', () => {
    expect(isHttps(MUSICBRAINZ_URL)).toBe(true);
    expect(isHttps(COVER_ART_URL)).toBe(true);
  });

  it('em produção recusa http', () => {
    expect(insecureUrlError('http://192.168.0.10:3333', false)).toMatch(/https/);
  });

  it('em produção aceita https', () => {
    expect(insecureUrlError('https://api.sleeve.app', false)).toBeNull();
  });

  it('em desenvolvimento aceita http (servidor no computador, rede local)', () => {
    expect(insecureUrlError('http://192.168.0.10:3333', true)).toBeNull();
  });
});

describe('resolveApiUrl', () => {
  it('usa EXPO_PUBLIC_API_URL quando definida, sem barra no fim', () => {
    expect(resolveApiUrl({ envUrl: 'https://api.sleeve.app/', platform: 'ios' })).toBe('https://api.sleeve.app');
  });

  it('no celular usa o IP do computador que roda o Expo', () => {
    expect(resolveApiUrl({ platform: 'ios', expoHostUri: '192.168.0.10:8081' })).toBe('http://192.168.0.10:3333');
  });

  it('no navegador usa o host da página', () => {
    expect(resolveApiUrl({ platform: 'web', webHostname: 'meupc.local' })).toBe('http://meupc.local:3333');
  });

  it('sem nenhuma informação cai em localhost', () => {
    expect(resolveApiUrl({ platform: 'android' })).toBe('http://localhost:3333');
  });
});
