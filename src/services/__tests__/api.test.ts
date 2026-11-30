import { api, ApiError, errorMessage } from '../api';

const reply = (status: number, body?: unknown, badJson = false) =>
  jest.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (badJson) throw new SyntaxError('json');
      return body;
    },
  })) as unknown as typeof fetch;

describe('api()', () => {
  it('manda JSON e o token no cabeçalho Authorization', async () => {
    global.fetch = reply(200, { ok: true });
    await api('/reviews', { method: 'POST', body: { a: 1 }, token: 'abc' });
    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(init).toMatchObject({ method: 'POST', body: '{"a":1}', headers: { Authorization: 'Bearer abc', 'Content-Type': 'application/json' } });
  });

  it('sem token não manda Authorization', async () => {
    global.fetch = reply(200, []);
    await api('/reviews');
    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('204 devolve null', async () => {
    global.fetch = reply(204);
    await expect(api('/auth/logout', { method: 'POST' })).resolves.toBeNull();
  });

  it('erro do servidor vira ApiError com a mensagem dele e o status', async () => {
    global.fetch = reply(403, { error: 'Você só pode alterar as suas avaliações.' });
    await expect(api('/reviews/r1', { method: 'DELETE' })).rejects.toEqual(new ApiError('Você só pode alterar as suas avaliações.', 403));
  });

  it('erro sem corpo JSON usa mensagem genérica', async () => {
    global.fetch = reply(500, undefined, true);
    await expect(api('/x')).rejects.toThrow('Erro 500 no servidor.');
  });

  it('falha de rede vira ApiError com status 0', async () => {
    global.fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;
    await expect(api('/x')).rejects.toMatchObject({ status: 0 });
  });

  it('fora do modo dev, endereço http é bloqueado antes de sair qualquer dado', async () => {
    const g = global as unknown as { __DEV__: boolean };
    const dev = g.__DEV__;
    g.__DEV__ = false;
    global.fetch = reply(200, {});
    try {
      await expect(api('/auth/login', { method: 'POST', body: { password: 'x' } })).rejects.toThrow(/https/);
      expect(global.fetch).not.toHaveBeenCalled();
    } finally {
      g.__DEV__ = dev;
    }
  });
});

it('errorMessage lida com qualquer valor', () => {
  expect(errorMessage(new Error('falhou'))).toBe('falhou');
  expect(errorMessage('???')).toBe('Algo deu errado. Tente de novo.');
});
