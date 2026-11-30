import { buildHistory, listenSummary, verdictCounts } from '../albumHistory';
import { formatDay, formatDayLong, formatDuration, isSameMonth, lastMonths } from '../date';
import { firstTracks } from '@/components/TrackList';
import type { Listen, Review } from '@/types';

const listen = (id: string, date: string): Listen => ({ id, albumId: 'a', user: 'Paulo', date });
const review = (extra: Partial<Review> = {}): Review => ({
  id: 'r1', albumId: 'a', album: { id: 'a', title: 'A', artist: 'B', year: null, type: 'EP' }, userId: 'u1',
  author: 'Paulo', verdict: 'gostei', text: 'ok', createdAt: '2026-05-01T00:00:00.000Z', ...extra,
});

describe('buildHistory', () => {
  it('junta tudo do mais recente para o mais antigo e marca a primeira escuta', () => {
    const events = buildHistory({
      listens: [listen('l2', '2026-06-01T00:00:00.000Z'), listen('l1', '2026-04-01T00:00:00.000Z')],
      myReview: review({ verdict: 'nao_gostei', updatedAt: '2026-07-01T00:00:00.000Z' }),
      wantItem: { albumId: 'a', user: 'Paulo', addedAt: '2026-03-01T00:00:00.000Z' },
    });
    expect(events.map((e) => e.text)).toEqual([
      'Editou a avaliação',
      'Ouviu de novo',
      'Avaliou: não gostei',
      'Primeira escuta',
      'Guardou para ouvir depois',
    ]);
    expect(events[1].listen?.id).toBe('l2');
    expect(events[2].icon).toBe('thumbs-down');
  });

  it('sem nada, lista vazia', () => {
    expect(buildHistory({ listens: [] })).toEqual([]);
  });
});

it('listenSummary', () => {
  expect(listenSummary([])).toBe('Você ainda não registrou nenhuma escuta.');
  expect(listenSummary([listen('l1', '2025-01-05T12:00:00.000Z')])).toBe('Ouvido 1 vez. Primeira escuta em 5 jan 2025.');
});

it('verdictCounts', () => {
  expect(verdictCounts([review(), review({ verdict: 'nao_gostei' }), review()])).toEqual({ total: 3, liked: 2, disliked: 1 });
});

describe('date', () => {
  it('formata datas e durações', () => {
    expect(formatDayLong('2026-10-12T12:00:00.000Z')).toBe('12 de outubro de 2026');
    expect(formatDay(new Date().toISOString())).not.toMatch(/\d{4}$/);
    expect(formatDuration(245466)).toBe('4:05');
  });

  it('últimos meses terminam no mês atual', () => {
    const months = lastMonths(3);
    const now = new Date();
    expect(months).toHaveLength(3);
    expect(months[2]).toMatchObject({ year: now.getFullYear(), month: now.getMonth() });
    expect(isSameMonth(now.toISOString(), now.getFullYear(), now.getMonth())).toBe(true);
  });
});

it('firstTracks corta a lista atravessando discos', () => {
  const track = (id: string) => ({ id, number: id, title: id, length: null });
  const discs = [
    { position: 1, format: 'CD', tracks: [track('1'), track('2')] },
    { position: 2, format: 'CD', tracks: [track('3'), track('4')] },
    { position: 3, format: 'CD', tracks: [track('5')] },
  ];
  expect(firstTracks(discs, 3).map((d) => d.tracks.map((t) => t.id))).toEqual([['1', '2'], ['3']]);
});
