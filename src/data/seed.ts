import { Listen, WantItem } from '@/types';
import { DEMO_USER_NAME } from '@/state/AuthContext';

/**
 * Dados de exemplo gravados só na primeira vez que o app abre (quando as
 * chaves ainda não existem no aparelho). Depois disso, o que vale é o que
 * está salvo. As avaliações de exemplo ficam no servidor desde a Etapa 5
 * (`server/db.js`).
 */

export const seedListens: Listen[] = [
  { id: 'l1', albumId: 'a1', user: DEMO_USER_NAME, date: '2026-08-30T23:00:00.000Z' },
  { id: 'l2', albumId: 'a1', user: DEMO_USER_NAME, date: '2026-09-02T21:40:00.000Z' },
  { id: 'l3', albumId: 'a1', user: DEMO_USER_NAME, date: '2026-10-04T12:15:00.000Z' },
  { id: 'l4', albumId: 'a3', user: DEMO_USER_NAME, date: '2026-08-18T23:50:00.000Z' },
  { id: 'l5', albumId: 'a3', user: DEMO_USER_NAME, date: '2026-09-21T10:20:00.000Z' },
  { id: 'l6', albumId: 'a4', user: DEMO_USER_NAME, date: '2026-07-28T19:30:00.000Z' },
  { id: 'l7', albumId: 'a5', user: DEMO_USER_NAME, date: '2026-10-11T18:00:00.000Z' },
];

export const seedWantList: WantItem[] = [
  { albumId: 'a6', user: DEMO_USER_NAME, addedAt: '2026-10-12T14:00:00.000Z' },
];
