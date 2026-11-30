const crypto = require('crypto');

/**
 * Senhas (refeito na Etapa 8, antes ficava em db.js).
 *
 * A senha nunca é guardada como texto. Guardamos "sal:hash":
 * - sal: 16 bytes aleatórios, diferentes para cada conta — duas pessoas com
 *   a mesma senha ficam com hashes diferentes;
 * - hash: scrypt (do próprio Node), um algoritmo feito para ser lento e
 *   gastar memória, o que encarece tentar milhões de senhas.
 */
const KEY_LENGTH = 64;

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Confere a senha digitada com o "sal:hash" guardado.
 * `timingSafeEqual` compara em tempo constante: o tempo da resposta não
 * revela quantos caracteres do hash bateram.
 */
function checkPassword(password, stored) {
  if (typeof password !== 'string' || typeof stored !== 'string') return false;
  const [salt, hash] = stored.split(':');
  if (!salt || !hash || hash.length !== KEY_LENGTH * 2) return false;
  const attempt = crypto.scryptSync(password, salt, KEY_LENGTH);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), attempt);
}

module.exports = { hashPassword, checkPassword };
