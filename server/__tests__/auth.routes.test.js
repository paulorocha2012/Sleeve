const request = require('supertest');
const { buildApp, DEMO_PASSWORD } = require('./helpers');
const { hashToken } = require('../src/security/tokens');

describe('rotas de conta (/auth)', () => {
  let app;
  let store;

  beforeEach(() => {
    ({ app, store } = buildApp({ LOGIN_MAX_ATTEMPTS: '3', LOGIN_BLOCK_MINUTES: '1' }));
  });

  describe('POST /auth/signup', () => {
    it('cria a conta e devolve usuário + token, sem a senha', async () => {
      const res = await request(app)
        .post('/auth/signup')
        .send({ name: '  Ana  ', email: 'ANA@Email.com ', password: 'abcdef' });

      expect(res.status).toBe(201);
      expect(res.body.user).toEqual({ id: expect.any(String), name: 'Ana', email: 'ana@email.com' });
      expect(res.body.token).toMatch(/^[a-f0-9]{64}$/);
      expect(JSON.stringify(res.body)).not.toContain('password');
    });

    it('guarda a senha como sal:hash, nunca em texto', async () => {
      await request(app).post('/auth/signup').send({ name: 'Ana', email: 'ana@email.com', password: 'abcdef' });
      const saved = store.data.users.find((u) => u.email === 'ana@email.com');
      expect(saved.password).not.toContain('abcdef');
      expect(saved.password).toMatch(/^[a-f0-9]{32}:[a-f0-9]{128}$/);
    });

    it('guarda só o hash do token, não o token', async () => {
      const res = await request(app).post('/auth/signup').send({ name: 'Ana', email: 'ana@email.com', password: 'abcdef' });
      expect(store.data.sessions[res.body.token]).toBeUndefined();
      expect(store.data.sessions[hashToken(res.body.token)]).toMatchObject({ userId: res.body.user.id });
    });

    it.each([
      [{ name: 'A', email: 'a@a.com', password: 'abcdef' }, 'Informe seu nome'],
      [{ name: 'Ana', email: 'sem-arroba', password: 'abcdef' }, 'E-mail inválido'],
      [{ name: 'Ana', email: 'a@a.com', password: '123' }, 'pelo menos 6'],
    ])('recusa dados inválidos (%o)', async (body, message) => {
      const res = await request(app).post('/auth/signup').send(body);
      expect(res.status).toBe(400);
      expect(res.body.error).toContain(message);
    });

    it('recusa e-mail já cadastrado (sem diferenciar maiúsculas)', async () => {
      const res = await request(app)
        .post('/auth/signup')
        .send({ name: 'Outro', email: 'PAULO@sleeve.app', password: 'abcdef' });
      expect(res.status).toBe(409);
    });
  });

  describe('POST /auth/login', () => {
    it('entra com a senha das contas de demonstração vinda do .env', async () => {
      const res = await request(app).post('/auth/login').send({ email: 'paulo@sleeve.app', password: DEMO_PASSWORD });
      expect(res.status).toBe(200);
      expect(res.body.user.name).toBe('Paulo R.');
    });

    it('usa a mesma mensagem para e-mail inexistente e senha errada', async () => {
      const wrongPass = await request(app).post('/auth/login').send({ email: 'paulo@sleeve.app', password: 'errada' });
      const noUser = await request(app).post('/auth/login').send({ email: 'ninguem@sleeve.app', password: 'errada' });
      expect(wrongPass.status).toBe(401);
      expect(noUser.status).toBe(401);
      expect(wrongPass.body.error).toBe(noUser.body.error);
    });

    it('recusa corpo sem e-mail/senha', async () => {
      const res = await request(app).post('/auth/login').send({});
      expect(res.status).toBe(401);
    });

    it('bloqueia depois de várias senhas erradas, mesmo que a próxima esteja certa', async () => {
      for (let i = 0; i < 3; i += 1) {
        await request(app).post('/auth/login').send({ email: 'paulo@sleeve.app', password: 'errada' });
      }
      const res = await request(app).post('/auth/login').send({ email: 'paulo@sleeve.app', password: DEMO_PASSWORD });
      expect(res.status).toBe(429);
      expect(res.headers['retry-after']).toBe('60');
      expect(res.body.error).toContain('Muitas tentativas');
    });

    it('o bloqueio de um e-mail não afeta outro', async () => {
      for (let i = 0; i < 3; i += 1) {
        await request(app).post('/auth/login').send({ email: 'paulo@sleeve.app', password: 'errada' });
      }
      const res = await request(app).post('/auth/login').send({ email: 'marina@sleeve.app', password: DEMO_PASSWORD });
      expect(res.status).toBe(200);
    });
  });

  describe('POST /auth/logout', () => {
    it('invalida o token', async () => {
      const login = await request(app).post('/auth/login').send({ email: 'paulo@sleeve.app', password: DEMO_PASSWORD });
      const auth = { Authorization: `Bearer ${login.body.token}` };

      expect((await request(app).post('/auth/logout').set(auth)).status).toBe(204);
      expect((await request(app).post('/auth/logout').set(auth)).status).toBe(401);
    });
  });
});

describe('contas de demonstração sem DEMO_PASSWORD', () => {
  it('existem, mas ninguém consegue entrar nelas', async () => {
    const { app, store } = buildApp({ DEMO_PASSWORD: '' });
    expect(store.data.users).toHaveLength(2);
    const res = await request(app).post('/auth/login').send({ email: 'paulo@sleeve.app', password: '123456' });
    expect(res.status).toBe(401);
  });
});
