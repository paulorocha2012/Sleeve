const request = require('supertest');
const { buildApp, DEMO_PASSWORD, ALBUM } = require('./helpers');
const { DAY_MS } = require('../src/security/tokens');

async function login(app, email = 'paulo@sleeve.app') {
  const res = await request(app).post('/auth/login').send({ email, password: DEMO_PASSWORD });
  return { Authorization: `Bearer ${res.body.token}` };
}

describe('rotas de avaliações (/reviews)', () => {
  let app;
  let store;

  beforeEach(() => {
    ({ app, store } = buildApp());
  });

  it('GET /reviews lista o feed do mais recente para o mais antigo, sem login', async () => {
    const res = await request(app).get('/reviews');
    expect(res.status).toBe(200);
    const dates = res.body.map((r) => r.createdAt);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  describe('POST /reviews', () => {
    it('exige token', async () => {
      const res = await request(app).post('/reviews').send({ album: ALBUM, verdict: 'gostei', text: 'Bom' });
      expect(res.status).toBe(401);
    });

    it('recusa token com formato errado', async () => {
      const res = await request(app).post('/reviews').set('Authorization', 'Bearer abc').send({});
      expect(res.status).toBe(401);
    });

    it('cria a avaliação com o resumo do álbum limpo', async () => {
      const auth = await login(app);
      const res = await request(app)
        .post('/reviews')
        .set(auth)
        .send({ album: { ...ALBUM, extra: 'descartado' }, verdict: 'gostei', text: '  Ótimo disco  ' });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ albumId: ALBUM.id, author: 'Paulo R.', verdict: 'gostei', text: 'Ótimo disco' });
      expect(res.body.album).toEqual(ALBUM);
    });

    it('recusa álbum inválido', async () => {
      const auth = await login(app);
      const res = await request(app).post('/reviews').set(auth).send({ album: { id: 'x' }, verdict: 'gostei', text: 'a' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Álbum inválido.');
    });

    it('recusa veredito ou texto inválidos', async () => {
      const auth = await login(app);
      const noVerdict = await request(app).post('/reviews').set(auth).send({ album: ALBUM, verdict: 'nota 5', text: 'a' });
      const tooLong = await request(app).post('/reviews').set(auth).send({ album: ALBUM, verdict: 'gostei', text: 'a'.repeat(501) });
      expect(noVerdict.status).toBe(400);
      expect(tooLong.body.error).toContain('500');
    });

    it('não deixa avaliar o mesmo álbum duas vezes', async () => {
      const auth = await login(app);
      await request(app).post('/reviews').set(auth).send({ album: ALBUM, verdict: 'gostei', text: 'a' });
      const res = await request(app).post('/reviews').set(auth).send({ album: ALBUM, verdict: 'nao_gostei', text: 'b' });
      expect(res.status).toBe(409);
    });
  });

  describe('PUT e DELETE /reviews/:id', () => {
    it('o dono edita e apaga', async () => {
      const auth = await login(app);
      const put = await request(app).put('/reviews/r2').set(auth).send({ verdict: 'nao_gostei', text: 'Mudei de ideia' });
      expect(put.status).toBe(200);
      expect(put.body).toMatchObject({ verdict: 'nao_gostei', text: 'Mudei de ideia', updatedAt: expect.any(String) });

      const del = await request(app).delete('/reviews/r2').set(auth);
      expect(del.status).toBe(204);
      expect(store.data.reviews.find((r) => r.id === 'r2')).toBeUndefined();
    });

    it('outra pessoa recebe 403 (autorização)', async () => {
      const marina = await login(app, 'marina@sleeve.app');
      expect((await request(app).put('/reviews/r1').set(marina).send({ verdict: 'gostei', text: 'x' })).status).toBe(403);
      expect((await request(app).delete('/reviews/r1').set(marina)).status).toBe(403);
    });

    it('avaliação inexistente dá 404', async () => {
      const auth = await login(app);
      expect((await request(app).delete('/reviews/nao-existe').set(auth)).status).toBe(404);
    });

    it('edição com dados inválidos dá 400', async () => {
      const auth = await login(app);
      const res = await request(app).put('/reviews/r1').set(auth).send({ verdict: 'gostei', text: '   ' });
      expect(res.status).toBe(400);
    });
  });

  it('DELETE /reviews/mine apaga só as avaliações de quem pediu', async () => {
    const auth = await login(app);
    expect((await request(app).delete('/reviews/mine').set(auth)).status).toBe(204);
    expect(store.data.reviews.every((r) => r.userId !== 'u1')).toBe(true);
    expect(store.data.reviews.some((r) => r.userId === 'u2')).toBe(true);
  });

  it('token vencido deixa de valer', async () => {
    const auth = await login(app);
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 31 * DAY_MS);
    try {
      const res = await request(app).delete('/reviews/mine').set(auth);
      expect(res.status).toBe(401);
    } finally {
      jest.restoreAllMocks();
    }
  });
});

describe('tratamento geral de HTTP', () => {
  const { app } = buildApp();

  it('manda cabeçalhos de segurança e esconde o x-powered-by', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('responde ao preflight do CORS', async () => {
    const res = await request(app).options('/reviews');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it('JSON malformado vira 400', async () => {
    const res = await request(app).post('/auth/login').set('Content-Type', 'application/json').send('{ruim');
    expect(res.status).toBe(400);
  });

  it('corpo grande demais vira 413', async () => {
    const res = await request(app).post('/auth/login').send({ email: 'a@a.com', password: 'x'.repeat(20000) });
    expect(res.status).toBe(413);
  });

  it('rota desconhecida vira 404 em JSON', async () => {
    const res = await request(app).get('/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });
});
