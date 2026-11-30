const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const request = require('supertest');
const { hashPassword, checkPassword } = require('../src/security/password');
const tokens = require('../src/security/tokens');
const { createLoginLimiter } = require('../src/security/loginLimiter');
const { loadConfig } = require('../src/config');
const { createStore } = require('../src/store');
const { errorHandler } = require('../src/middleware/http');
const validation = require('../src/validation');
const { silentLogger } = require('./helpers');

describe('password (scrypt)', () => {
  it('confere a senha certa e recusa a errada', () => {
    const stored = hashPassword('minha-senha');
    expect(checkPassword('minha-senha', stored)).toBe(true);
    expect(checkPassword('outra', stored)).toBe(false);
  });

  it('gera hashes diferentes para a mesma senha (sal aleatório)', () => {
    expect(hashPassword('igual')).not.toBe(hashPassword('igual'));
  });

  it('não quebra com valor guardado malformado', () => {
    expect(checkPassword('x', 'sem-dois-pontos')).toBe(false);
    expect(checkPassword('x', 'sal:curto')).toBe(false);
    expect(checkPassword(undefined, hashPassword('x'))).toBe(false);
  });
});

describe('tokens de sessão', () => {
  const NOW = Date.parse('2026-11-30T12:00:00Z');

  it('cria sessão guardando só o hash e encontra pelo token', () => {
    const sessions = {};
    const token = tokens.createSession(sessions, 'u1', 30, NOW);
    expect(Object.keys(sessions)).toEqual([tokens.hashToken(token)]);
    expect(tokens.findSession(sessions, token, NOW)).toBe('u1');
  });

  it('sessão vencida não vale', () => {
    const sessions = {};
    const token = tokens.createSession(sessions, 'u1', 1, NOW);
    expect(tokens.findSession(sessions, token, NOW + tokens.DAY_MS + 1)).toBeNull();
  });

  it('endSession remove a sessão', () => {
    const sessions = {};
    const token = tokens.createSession(sessions, 'u1', 1, NOW);
    tokens.endSession(sessions, token);
    expect(tokens.findSession(sessions, token, NOW)).toBeNull();
    expect(tokens.findSession(sessions, null, NOW)).toBeNull();
  });

  it('readBearer só aceita "Bearer <64 hex>"', () => {
    const token = 'a'.repeat(64);
    expect(tokens.readBearer(`Bearer ${token}`)).toBe(token);
    expect(tokens.readBearer(token)).toBeNull();
    expect(tokens.readBearer('Bearer ../../etc')).toBeNull();
    expect(tokens.readBearer(undefined)).toBeNull();
  });

  it('pruneSessions tira vencidas e as do formato antigo (token em texto)', () => {
    const sessions = { velho: 'u1' };
    const token = tokens.createSession(sessions, 'u1', 1, NOW);
    tokens.createSession(sessions, 'u2', 1, NOW - 2 * tokens.DAY_MS);
    expect(tokens.pruneSessions(sessions, NOW)).toBe(2);
    expect(tokens.findSession(sessions, token, NOW)).toBe('u1');
  });
});

describe('limite de tentativas de login', () => {
  it('bloqueia depois do máximo e libera quando o tempo passa', () => {
    let now = 0;
    const limiter = createLoginLimiter({ maxAttempts: 2, blockMinutes: 1 }, () => now);
    limiter.registerFailure('a');
    expect(limiter.secondsBlocked('a')).toBe(0);
    limiter.registerFailure('a');
    expect(limiter.secondsBlocked('a')).toBe(60);
    now = 61_000;
    expect(limiter.secondsBlocked('a')).toBe(0);
  });

  it('sucesso zera a contagem', () => {
    const limiter = createLoginLimiter({ maxAttempts: 2, blockMinutes: 1 }, () => 0);
    limiter.registerFailure('a');
    limiter.registerSuccess('a');
    limiter.registerFailure('a');
    expect(limiter.secondsBlocked('a')).toBe(0);
  });
});

describe('config (.env)', () => {
  it('usa valores padrão seguros quando nada foi definido', () => {
    const config = loadConfig({});
    expect(config).toMatchObject({ port: 3333, tokenTtlDays: 30, demoPassword: null, tls: null, corsOrigin: '*' });
  });

  it('lê as variáveis definidas', () => {
    const config = loadConfig({ PORT: '4000', TOKEN_TTL_DAYS: '7', TLS_CERT_FILE: 'c.pem', TLS_KEY_FILE: 'k.pem', DATA_FILE: 'x.json' });
    expect(config.port).toBe(4000);
    expect(config.tokenTtlDays).toBe(7);
    expect(config.tls.certFile).toMatch(/c\.pem$/);
    expect(config.dataFile).toMatch(/x\.json$/);
  });

  it('recusa número inválido e certificado sem chave', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrow('PORT');
    expect(() => loadConfig({ TLS_CERT_FILE: 'c.pem' })).toThrow('TLS');
  });
});

describe('store (data.json)', () => {
  let dir;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sleeve-'));
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  it('cria o arquivo na primeira vez e lê de volta depois', () => {
    const file = path.join(dir, 'data.json');
    const first = createStore({ file, demoPassword: 'x' });
    expect(first.seeded).toBe(true);
    first.data.reviews = [];
    first.save();

    const second = createStore({ file, demoPassword: 'x' });
    expect(second.seeded).toBe(false);
    expect(second.data.reviews).toEqual([]);
  });

  it('limpa sessões do formato antigo ao abrir', () => {
    const file = path.join(dir, 'data.json');
    fs.writeFileSync(file, JSON.stringify({ users: [], reviews: [], sessions: { tokenEmTexto: 'u1' } }));
    const store = createStore({ file });
    expect(store.data.sessions).toEqual({});
    expect(JSON.parse(fs.readFileSync(file, 'utf8')).sessions).toEqual({});
  });
});

describe('validação', () => {
  it('cleanAlbum aceita null no ano e recusa ano absurdo', () => {
    const album = { id: 'A1B2C3D4-0000-4000-8000-000000000001', title: 'X', artist: 'Y', year: null, type: 'EP' };
    expect(validation.cleanAlbum(album)).toMatchObject({ id: album.id.toLowerCase(), year: null });
    expect(validation.cleanAlbum({ ...album, year: 99999 })).toBeNull();
    expect(validation.cleanAlbum({ ...album, type: 'Single' })).toBeNull();
    expect(validation.cleanAlbum(null)).toBeNull();
  });

  it('signUpError limita nome e senha longos', () => {
    expect(validation.signUpError({ name: 'a'.repeat(81), email: 'a@a.com', password: 'abcdef' })).toContain('80');
    expect(validation.signUpError({ name: 'Ana', email: 'a@a.com', password: 'a'.repeat(129) })).toContain('128');
    expect(validation.signUpError()).toContain('nome');
  });
});

describe('errorHandler', () => {
  it('erro inesperado vira 500 genérico, sem detalhes internos', async () => {
    const app = express();
    app.get('/boom', () => {
      throw new Error('/caminho/secreto/arquivo.js falhou');
    });
    app.use(errorHandler(silentLogger));
    const res = await request(app).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Erro interno no servidor.');
    expect(JSON.stringify(res.body)).not.toContain('secreto');
  });
});
