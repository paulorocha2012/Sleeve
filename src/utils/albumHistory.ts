import { Listen, Review, WantItem } from '@/types';
import { formatDay } from './date';

/**
 * Montagem da "Sua história com o álbum" do Detalhe (Etapa 8: saiu de
 * dentro da tela). Funções puras — recebem os dados e devolvem o que mostrar.
 */
export type HistoryIcon = 'headphones' | 'thumbs-up' | 'thumbs-down' | 'edit-3' | 'bookmark';

export interface HistoryEvent {
  id: string;
  date: string;
  icon: HistoryIcon;
  text: string;
  /** Presente nas escutas: é o que a tela remove quando a pessoa toca no ×. */
  listen?: Listen;
}

interface HistoryInput {
  /** Escutas do usuário com o álbum, da mais recente para a mais antiga. */
  listens: Listen[];
  myReview?: Review;
  wantItem?: WantItem;
}

/** Junta escutas, avaliação, edição e "Quero ouvir" numa lista só, do mais recente para o mais antigo. */
export function buildHistory({ listens, myReview, wantItem }: HistoryInput): HistoryEvent[] {
  const events: HistoryEvent[] = listens.map((listen, i) => ({
    id: listen.id,
    date: listen.date,
    icon: 'headphones',
    text: i === listens.length - 1 ? 'Primeira escuta' : 'Ouviu de novo',
    listen,
  }));
  if (myReview) {
    const liked = myReview.verdict === 'gostei';
    events.push({
      id: `review-${myReview.id}`,
      date: myReview.createdAt,
      icon: liked ? 'thumbs-up' : 'thumbs-down',
      text: liked ? 'Avaliou: gostei' : 'Avaliou: não gostei',
    });
    if (myReview.updatedAt) {
      events.push({ id: `edit-${myReview.id}`, date: myReview.updatedAt, icon: 'edit-3', text: 'Editou a avaliação' });
    }
  }
  if (wantItem) {
    events.push({ id: 'want', date: wantItem.addedAt, icon: 'bookmark', text: 'Guardou para ouvir depois' });
  }
  return events.sort((a, b) => b.date.localeCompare(a.date));
}

/** "Ouvido 3 vezes. Primeira escuta em 12 out." */
export function listenSummary(listens: Listen[]) {
  if (listens.length === 0) return 'Você ainda não registrou nenhuma escuta.';
  const times = listens.length === 1 ? '1 vez' : `${listens.length} vezes`;
  return `Ouvido ${times}. Primeira escuta em ${formatDay(listens[listens.length - 1].date)}.`;
}

export function verdictCounts(reviews: Review[]) {
  const liked = reviews.filter((r) => r.verdict === 'gostei').length;
  return { total: reviews.length, liked, disliked: reviews.length - liked };
}
