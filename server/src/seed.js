/**
 * Dados de exemplo criados na primeira vez que o servidor roda.
 *
 * Etapa 8: a senha das contas de demonstração não fica mais escrita aqui.
 * Quem chama passa o hash pronto, calculado a partir de DEMO_PASSWORD
 * (server/.env). Os e-mails continuam públicos: são só contas de teste.
 */

// Resumos de álbuns reais do MusicBrainz (Etapa 6): `id` é o MBID do release-group.
const CLUBE = { id: 'b29e94e7-0b0b-3a66-ab06-e02f8fa5054f', title: 'Clube da Esquina', artist: 'Milton Nascimento & Lô Borges', year: 1972, type: 'Álbum' };
const IN_RAINBOWS = { id: '6e335887-60ba-38f0-95af-fae7774336bf', title: 'In Rainbows', artist: 'Radiohead', year: 2007, type: 'Álbum' };
const DONT_SMILE = { id: '406e4a2d-d632-40bc-8119-78f895a3f3c1', title: 'dont smile at me', artist: 'Billie Eilish', year: 2017, type: 'EP' };
const ACABOU_CHORARE = { id: '65790705-6d7b-3596-a427-fe5b8ab6481d', title: 'Acabou chorare', artist: 'Novos Baianos', year: 1972, type: 'Álbum' };

const DEMO_EMAILS = ['paulo@sleeve.app', 'marina@sleeve.app'];

function seedData(demoPasswordHash) {
  return {
    users: [
      { id: 'u1', name: 'Paulo R.', email: DEMO_EMAILS[0], password: demoPasswordHash },
      { id: 'u2', name: 'Marina S.', email: DEMO_EMAILS[1], password: demoPasswordHash },
    ],
    // hash do token → { userId, expiresAt } (ver security/tokens.js)
    sessions: {},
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

module.exports = { seedData, DEMO_EMAILS };
