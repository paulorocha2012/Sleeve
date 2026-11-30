import { Album, Listen, WantItem } from '@/types';
import { DEMO_USER_NAME } from '@/state/AuthContext';

/**
 * Dados de exemplo gravados só na primeira vez que o app abre (quando as
 * chaves ainda não existem no aparelho). Depois disso, o que vale é o que
 * está salvo. As avaliações de exemplo ficam no servidor (`server/src/seed.js`).
 *
 * Desde a Etapa 6 os ids são MBIDs reais do MusicBrainz, então capa, faixas
 * e "Mais do artista" funcionam para esses álbuns também.
 */

const CLUBE = 'b29e94e7-0b0b-3a66-ab06-e02f8fa5054f';
const IN_RAINBOWS = '6e335887-60ba-38f0-95af-fae7774336bf';
const DONT_SMILE = '406e4a2d-d632-40bc-8119-78f895a3f3c1';
const CURRENTS = '08aa7a6c-3e43-4459-87b2-e47faf3a088a';
const CAJU = '5e729eed-4ef1-4445-a285-75c197c36127';

/** Álbuns citados nos dados de exemplo, para o Perfil já ter título e artista. */
export const seedAlbums: Record<string, Album> = {
  [CLUBE]: { id: CLUBE, title: 'Clube da Esquina', artist: 'Milton Nascimento & Lô Borges', year: 1972, type: 'Álbum' },
  [IN_RAINBOWS]: { id: IN_RAINBOWS, title: 'In Rainbows', artist: 'Radiohead', year: 2007, type: 'Álbum' },
  [DONT_SMILE]: { id: DONT_SMILE, title: 'dont smile at me', artist: 'Billie Eilish', year: 2017, type: 'EP' },
  [CURRENTS]: { id: CURRENTS, title: 'Currents', artist: 'Tame Impala', year: 2015, type: 'Álbum' },
  [CAJU]: { id: CAJU, title: 'Caju', artist: 'Liniker', year: 2024, type: 'Álbum' },
};

export const seedListens: Listen[] = [
  { id: 'l1', albumId: CLUBE, user: DEMO_USER_NAME, date: '2026-08-30T23:00:00.000Z' },
  { id: 'l2', albumId: CLUBE, user: DEMO_USER_NAME, date: '2026-09-02T21:40:00.000Z' },
  { id: 'l3', albumId: CLUBE, user: DEMO_USER_NAME, date: '2026-10-04T12:15:00.000Z' },
  { id: 'l4', albumId: IN_RAINBOWS, user: DEMO_USER_NAME, date: '2026-08-18T23:50:00.000Z' },
  { id: 'l5', albumId: IN_RAINBOWS, user: DEMO_USER_NAME, date: '2026-09-21T10:20:00.000Z' },
  { id: 'l6', albumId: DONT_SMILE, user: DEMO_USER_NAME, date: '2026-07-28T19:30:00.000Z' },
  { id: 'l7', albumId: CURRENTS, user: DEMO_USER_NAME, date: '2026-10-11T18:00:00.000Z' },
];

export const seedWantList: WantItem[] = [
  { albumId: CAJU, user: DEMO_USER_NAME, addedAt: '2026-10-12T14:00:00.000Z' },
];
