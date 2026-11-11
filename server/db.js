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

// Resumos de álbuns usados nas avaliações de exemplo.
const CLUBE = { id: 'b29e94e7-0b0b-3a66-ab06-e02f8fa5054f', title: 'Clube da Esquina', artist: 'Milton Nascimento & Lô Borges', year: 1972, type: 'Álbum' };
const IN_RAINBOWS = { id: '6e335887-60ba-38f0-95af-fae7774336bf', title: 'In Rainbows', artist: 'Radiohead', year: 2007, type: 'Álbum' };
const DONT_SMILE = { id: '406e4a2d-d632-40bc-8119-78f895a3f3c1', title: 'dont smile at me', artist: 'Billie Eilish', year: 2017, type: 'EP' };
const ACABOU_CHORARE = { id: '65790705-6d7b-3596-a427-fe5b8ab6481d', title: 'Acabou chorare', artist: 'Novos Baianos', year: 1972, type: 'Álbum' };

function seed() {
  return {
    users: [
      { id: 'u1', name: 'Paulo R.', email: 'paulo@sleeve.app', password: hashPassword('123456') },
      { id: 'u2', name: 'Marina S.', email: 'marina@sleeve.app', password: hashPassword('123456') },
    ],
    // token → id do usuário (quem está logado em qual aparelho)
    sessions: {},
    // Álbuns reais do MusicBrainz (Etapa 6): `albumId` é o MBID do release-group.
    reviews: [
      {
        id: 'r1', albumId: CLUBE.id, album: CLUBE, userId: 'u1', author: 'Paulo R.', verdict: 'gostei',
        text: 'Do início ao fim sem um momento fraco. A produção respira e deixa espaço pra voz contar a história — dá pra ouvir as duas partes em sequência sem cansar.',
        createdAt: '2026-09-02T22:10:00.000Z',
      },
      {
        id: 'r2', albumId: IN_RAINBOWS.id, album: IN_RAINBOWS, userId: 'u1', author: 'Paulo R.', verdict: 'gostei',
        text: 'Atmosférico e coerente, ótimo pra ouvir em sequência.',
        createdAt: '2026-08-19T01:30:00.000Z',
      },
      {
        id: 'r3', albumId: DONT_SMILE.id, album: DONT_SMILE, userId: 'u1', author: 'Paulo R.', verdict: 'nao_gostei',
        text: 'Boas ideias soltas, mas não emenda como EP.',
        createdAt: '2026-07-28T20:05:00.000Z',
      },
      {
        id: 'r4', albumId: ACABOU_CHORARE.id, album: ACABOU_CHORARE, userId: 'u2', author: 'Marina S.', verdict: 'gostei',
        text: 'Leve e solar, dá vontade de repetir na hora.',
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

// data.json criado antes da Etapa 6 tem avaliações sem o resumo do álbum.
if (data.reviews.some((r) => !r.album)) {
  console.warn('Aviso: data.json tem avaliações da Etapa 5 (sem álbum). Rode "npm --prefix server run reset".');
}

module.exports = { data, save, hashPassword, checkPassword };
