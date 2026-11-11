const crypto = require('crypto');
const express = require('express');
const { data, save, hashPassword, checkPassword } = require('./db');

/**
 * Backend do Sleeve (Etapa 5). Responsável por:
 * - contas: cadastro e login com senha conferida aqui;
 * - avaliações: criar, listar (feed de todo mundo), editar e apagar.
 *
 * Etapa 6: cada avaliação guarda também um resumo do álbum (vindo do
 * MusicBrainz pelo app), para o feed mostrar título e artista direto.
 *
 * O app nunca decide sozinho se uma avaliação pode ser gravada: ele valida
 * para dar retorno rápido, mas quem garante as regras é o servidor.
 */
const PORT = process.env.PORT || 3333;
const MAX_TEXT = 500;
const MIN_PASSWORD = 6;
const VERDICTS = ['gostei', 'nao_gostei'];
const ALBUM_TYPES = ['Álbum', 'EP'];
const MAX_NAME = 300;

const app = express();
app.use(express.json());

// Permite chamadas do app rodando no navegador (npm run web).
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  console.log(`${new Date().toLocaleTimeString()}  ${req.method} ${req.path}`);
  next();
});

// ---------- auxiliares ----------

const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email });

function startSession(user) {
  const token = crypto.randomBytes(24).toString('hex');
  data.sessions[token] = user.id;
  save();
  return { user: publicUser(user), token };
}

/** Exige "Authorization: Bearer <token>" válido. Coloca o usuário em req.user. */
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const user = data.users.find((u) => u.id === data.sessions[token]);
  if (!user) return res.status(401).json({ error: 'Sua sessão expirou. Entre de novo.' });
  req.user = user;
  req.token = token;
  next();
}

/** Valida veredito e crítica; devolve a mensagem de erro ou null. */
function reviewError(verdict, text) {
  if (!VERDICTS.includes(verdict)) return 'Escolha gostei ou não gostei.';
  if (typeof text !== 'string' || text.trim().length === 0) return 'Escreva sua crítica.';
  if (text.trim().length > MAX_TEXT) return `A crítica pode ter até ${MAX_TEXT} caracteres.`;
  return null;
}

const isName = (v) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= MAX_NAME;

/**
 * Confere o resumo do álbum enviado pelo app e devolve só os campos
 * conhecidos (ou null se for inválido). `id` é o MBID do MusicBrainz.
 */
function cleanAlbum(album) {
  if (!album || typeof album !== 'object') return null;
  const { id, title, artist, year, type } = album;
  if (!/^[0-9a-f-]{36}$/i.test(id || '')) return null;
  if (!isName(title) || !isName(artist) || !ALBUM_TYPES.includes(type)) return null;
  if (year !== null && !Number.isInteger(year)) return null;
  return { id: id.toLowerCase(), title: title.trim(), artist: artist.trim(), year, type };
}

// ---------- rotas ----------

app.get('/health', (req, res) => res.json({ ok: true }));

app.post('/auth/signup', (req, res) => {
  const { name, email, password } = req.body || {};
  if (typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Informe seu nome (pelo menos 2 letras).' });
  }
  if (!isEmail(email)) return res.status(400).json({ error: 'E-mail inválido.' });
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    return res.status(400).json({ error: `A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.` });
  }
  const normalized = email.trim().toLowerCase();
  if (data.users.some((u) => u.email === normalized)) {
    return res.status(409).json({ error: 'Já existe uma conta com esse e-mail.' });
  }
  const user = { id: crypto.randomUUID(), name: name.trim(), email: normalized, password: hashPassword(password) };
  data.users.push(user);
  res.status(201).json(startSession(user));
});

app.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = isEmail(email) && data.users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || typeof password !== 'string' || !checkPassword(password, user.password)) {
    return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
  }
  res.json(startSession(user));
});

app.post('/auth/logout', auth, (req, res) => {
  delete data.sessions[req.token];
  save();
  res.sendStatus(204);
});

// Feed: avaliações de todo mundo, da mais recente para a mais antiga.
app.get('/reviews', (req, res) => {
  res.json([...data.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
});

app.post('/reviews', auth, (req, res) => {
  const { verdict, text } = req.body || {};
  const album = cleanAlbum((req.body || {}).album);
  if (!album) return res.status(400).json({ error: 'Álbum inválido.' });
  const error = reviewError(verdict, text);
  if (error) return res.status(400).json({ error });
  if (data.reviews.some((r) => r.albumId === album.id && r.userId === req.user.id)) {
    return res.status(409).json({ error: 'Você já avaliou este álbum. Edite a avaliação existente.' });
  }
  const review = {
    id: crypto.randomUUID(),
    albumId: album.id,
    album,
    userId: req.user.id,
    author: req.user.name,
    verdict,
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };
  data.reviews.push(review);
  save();
  res.status(201).json(review);
});

// Apaga todas as avaliações do usuário logado ("Apagar meus dados").
// Fica antes de "/reviews/:id" para "mine" não ser lido como um id.
app.delete('/reviews/mine', auth, (req, res) => {
  data.reviews = data.reviews.filter((r) => r.userId !== req.user.id);
  save();
  res.sendStatus(204);
});

/** Encontra a avaliação e confere se é do usuário logado. */
function ownReview(req, res) {
  const review = data.reviews.find((r) => r.id === req.params.id);
  if (!review) {
    res.status(404).json({ error: 'Essa avaliação não existe mais.' });
    return null;
  }
  if (review.userId !== req.user.id) {
    res.status(403).json({ error: 'Você só pode alterar as suas avaliações.' });
    return null;
  }
  return review;
}

app.put('/reviews/:id', auth, (req, res) => {
  const review = ownReview(req, res);
  if (!review) return;
  const { verdict, text } = req.body || {};
  const error = reviewError(verdict, text);
  if (error) return res.status(400).json({ error });
  review.verdict = verdict;
  review.text = text.trim();
  review.updatedAt = new Date().toISOString();
  save();
  res.json(review);
});

app.delete('/reviews/:id', auth, (req, res) => {
  const review = ownReview(req, res);
  if (!review) return;
  data.reviews = data.reviews.filter((r) => r.id !== review.id);
  save();
  res.sendStatus(204);
});

// JSON malformado no corpo da requisição.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Requisição inválida.' });
  console.error(err);
  res.status(500).json({ error: 'Erro interno no servidor.' });
});

app.listen(PORT, () => {
  console.log(`Servidor do Sleeve rodando na porta ${PORT}`);
  console.log('Conta de demonstração: paulo@sleeve.app / 123456');
});
