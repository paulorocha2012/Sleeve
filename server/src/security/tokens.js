const crypto = require('crypto');

/**
 * Tokens de sessão (Etapa 8).
 *
 * - O token é 32 bytes aleatórios (64 caracteres hex). Ele só existe em
 *   texto em dois lugares: na resposta do login e no aparelho da pessoa
 *   (SecureStore).
 * - No servidor guardamos só o **hash SHA-256** do token. Se alguém copiar o
 *   data.json, não consegue usar as sessões que estão lá.
 * - Cada sessão tem **validade** (`expiresAt`). Vencida, o token não vale
 *   mais e o app pede login de novo.
 */
const DAY_MS = 24 * 60 * 60 * 1000;
const TOKEN_FORMAT = /^[a-f0-9]{64}$/;

const newToken = () => crypto.randomBytes(32).toString('hex');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

/** Tira o token do cabeçalho "Authorization: Bearer <token>" (ou null se o formato estiver errado). */
function readBearer(header) {
  const match = /^Bearer (\S+)$/.exec(header || '');
  return match && TOKEN_FORMAT.test(match[1]) ? match[1] : null;
}

/**
 * Sessões guardadas em `data.sessions`: { [hashDoToken]: { userId, expiresAt } }.
 * `now` é parâmetro para os testes conseguirem "avançar o relógio".
 */
function createSession(sessions, userId, ttlDays, now = Date.now()) {
  const token = newToken();
  sessions[hashToken(token)] = { userId, expiresAt: new Date(now + ttlDays * DAY_MS).toISOString() };
  return token;
}

/** Devolve o id do usuário dono do token, ou null se não existe / venceu. */
function findSession(sessions, token, now = Date.now()) {
  if (!token) return null;
  const session = sessions[hashToken(token)];
  if (!session || typeof session !== 'object') return null;
  if (Date.parse(session.expiresAt) <= now) return null;
  return session.userId;
}

function endSession(sessions, token) {
  delete sessions[hashToken(token)];
}

/**
 * Remove sessões vencidas e as do formato antigo (Etapas 5–7 guardavam o
 * token em texto: { token: userId }). Devolve quantas removeu.
 */
function pruneSessions(sessions, now = Date.now()) {
  let removed = 0;
  for (const [key, session] of Object.entries(sessions)) {
    const valid = session && typeof session === 'object' && Date.parse(session.expiresAt) > now;
    if (!valid) {
      delete sessions[key];
      removed += 1;
    }
  }
  return removed;
}

module.exports = { hashToken, readBearer, createSession, findSession, endSession, pruneSessions, DAY_MS };
