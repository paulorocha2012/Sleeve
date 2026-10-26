const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * "Banco de dados" do Sleeve: um arquivo JSON (server/data.json).
 *
 * Ao iniciar, o servidor lê o arquivo inteiro para a memória (`data`).
 * Toda alteração muda `data` e chama `save()`, que reescreve o arquivo.
 * Se o arquivo não existe (primeira vez), começa com os dados de exemplo.
 */
const FILE = path.join(__dirname, 'data.json');

/** Senha nunca é guardada como texto: guarda "sal:hash" (scrypt, do próprio Node). */
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const attempt = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(attempt, 'hex'));
}

function seed() {
  return {
    users: [
      { id: 'u1', name: 'Paulo R.', email: 'paulo@sleeve.app', password: hashPassword('123456') },
      { id: 'u2', name: 'Marina S.', email: 'marina@sleeve.app', password: hashPassword('123456') },
    ],
    // token → id do usuário (quem está logado em qual aparelho)
    sessions: {},
    reviews: [
      {
        id: 'r1', albumId: 'a1', userId: 'u1', author: 'Paulo R.', verdict: 'gostei',
        text: 'Do início ao fim sem um momento fraco. A produção respira e deixa espaço pra voz contar a história — em especial a faixa 4, que resume o disco inteiro em três minutos.',
        createdAt: '2026-09-02T22:10:00.000Z',
      },
      {
        id: 'r2', albumId: 'a3', userId: 'u1', author: 'Paulo R.', verdict: 'gostei',
        text: 'Atmosférico e coerente, ótimo pra ouvir em sequência.',
        createdAt: '2026-08-19T01:30:00.000Z',
      },
      {
        id: 'r3', albumId: 'a4', userId: 'u1', author: 'Paulo R.', verdict: 'nao_gostei',
        text: 'Boas ideias soltas, mas não emenda como EP.',
        createdAt: '2026-07-28T20:05:00.000Z',
      },
      {
        id: 'r4', albumId: 'a2', userId: 'u2', author: 'Marina S.', verdict: 'gostei',
        text: 'EP curto mas certeiro, dá vontade de repetir na hora.',
        createdAt: '2026-07-14T15:40:00.000Z',
      },
    ],
  };
}

const data = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : seed();

function save() {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

if (!fs.existsSync(FILE)) save();

module.exports = { data, save, hashPassword, checkPassword };
