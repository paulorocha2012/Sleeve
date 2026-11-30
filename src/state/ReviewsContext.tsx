import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Album, Draft, Review, Verdict } from '@/types';
import { KEYS } from '@/storage/storage';
import { usePersistentState } from '@/storage/usePersistentState';
import { api, ApiError, errorMessage } from '@/services/api';
import { DEMO_USER_NAME, useAuth } from './AuthContext';

interface ReviewsContextValue {
  reviews: Review[];
  /** Nome do usuário logado (vem do AuthContext). */
  currentUser: string;
  /** Id do usuário logado — é ele que diz se uma avaliação é "minha". */
  currentUserId: string | null;
  ready: boolean;
  /** true enquanto busca o feed no servidor. */
  loading: boolean;
  /** Mensagem do último erro ao buscar o feed (ou null). */
  syncError: string | null;
  refresh: () => Promise<void>;
  addReview: (album: Album, verdict: Verdict, text: string) => Promise<void>;
  updateReview: (id: string, verdict: Verdict, text: string) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
  reviewsForAlbum: (albumId: string) => Review[];
  myReviewFor: (albumId: string) => Review | undefined;
  draftFor: (albumId: string) => Draft | undefined;
  saveDraft: (albumId: string, verdict: Verdict | null, text: string) => void;
  discardDraft: (albumId: string) => void;
  /** Apaga avaliações (no servidor) e rascunhos (no aparelho) do usuário logado. */
  clearMine: () => Promise<void>;
}

const ReviewsContext = createContext<ReviewsContextValue | undefined>(undefined);

type FeedResult = { list: Review[] } | { error: string };

/** GET /reviews sem mexer em estado nenhum: devolve a lista ou a mensagem de erro. */
async function requestFeed(): Promise<FeedResult> {
  try {
    return { list: await api<Review[]>('/reviews') };
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

/**
 * Avaliações e rascunhos.
 *
 * - **Avaliações** (Etapa 5): ficam no backend. Criar/editar/apagar chamam a
 *   API e, só se o servidor aceitar, o estado local é atualizado. Se ele
 *   recusar, a função lança o erro e a tela mostra a mensagem.
 *   A última lista recebida fica em cache no aparelho (`sleeve:feed-cache`)
 *   para o feed abrir na hora, mesmo sem conexão.
 * - **Rascunhos**: continuam só no aparelho (`sleeve:rascunhos`).
 */
export function ReviewsProvider({ children }: { children: React.ReactNode }) {
  const [reviews, setReviews, reviewsReady] = usePersistentState<Review[]>(KEYS.feedCache, []);
  const [drafts, setDrafts, draftsReady] = usePersistentState<Draft[]>(KEYS.drafts, []);
  const [refreshing, setRefreshing] = useState(false);
  /** Conta cujo feed já foi buscado depois de entrar (para saber se ainda está carregando). */
  const [syncedUser, setSyncedUser] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const { user, token, signOut } = useAuth();
  const currentUser = user?.name ?? DEMO_USER_NAME;
  const currentUserId = user?.id ?? null;

  /** Roda uma chamada à API; se o token não vale mais (401), desloga. */
  const call = useCallback(
    async <T,>(request: () => Promise<T>) => {
      try {
        return await request();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) signOut();
        throw error;
      }
    },
    [signOut],
  );

  /** Aplica o resultado de `requestFeed`: lista nova ou mensagem de erro (o cache continua na tela). */
  const applyFeed = useCallback(
    (result: FeedResult) => {
      if ('list' in result) {
        setReviews(result.list);
        setSyncError(null);
      } else {
        setSyncError(result.error);
      }
    },
    [setReviews],
  );

  /** "Puxar para atualizar" e o botão "Tentar de novo" do Feed. */
  const refresh = useCallback(async () => {
    setRefreshing(true);
    applyFeed(await requestFeed());
    setRefreshing(false);
  }, [applyFeed]);

  // Busca o feed sempre que alguém entra na conta (e ao abrir o app logado).
  useEffect(() => {
    if (!currentUserId) return;
    let active = true;
    requestFeed().then((result) => {
      if (!active) return;
      applyFeed(result);
      setSyncedUser(currentUserId);
    });
    return () => {
      active = false;
    };
  }, [currentUserId, applyFeed]);

  const loading = refreshing || (currentUserId !== null && syncedUser !== currentUserId);

  const value = useMemo<ReviewsContextValue>(() => {
    const isMyDraft = (d: Draft, albumId: string) => d.albumId === albumId && d.author === currentUser;

    return {
      reviews,
      currentUser,
      currentUserId,
      ready: reviewsReady && draftsReady,
      loading,
      syncError,
      refresh,

      // Criar: POST /reviews → o servidor devolve a avaliação com id e data.
      // O resumo do álbum (título, artista, ano, tipo) vai junto (Etapa 6).
      addReview: async (album, verdict, text) => {
        const created = await call(() =>
          api<Review>('/reviews', { method: 'POST', body: { album, verdict, text }, token }),
        );
        setReviews((prev) => [created, ...prev]);
      },

      // Atualizar: PUT /reviews/:id
      updateReview: async (id, verdict, text) => {
        const updated = await call(() =>
          api<Review>(`/reviews/${id}`, { method: 'PUT', body: { verdict, text }, token }),
        );
        setReviews((prev) => prev.map((r) => (r.id === id ? updated : r)));
      },

      // Remover: DELETE /reviews/:id
      deleteReview: async (id) => {
        await call(() => api(`/reviews/${id}`, { method: 'DELETE', token }));
        setReviews((prev) => prev.filter((r) => r.id !== id));
      },

      reviewsForAlbum: (albumId) => reviews.filter((r) => r.albumId === albumId),
      myReviewFor: (albumId) => reviews.find((r) => r.albumId === albumId && r.userId === currentUserId),

      draftFor: (albumId) => drafts.find((d) => isMyDraft(d, albumId)),
      saveDraft: (albumId, verdict, text) => {
        const draft: Draft = { albumId, author: currentUser, verdict, text, updatedAt: new Date().toISOString() };
        setDrafts((prev) => [draft, ...prev.filter((d) => !isMyDraft(d, albumId))]);
      },
      discardDraft: (albumId) => {
        setDrafts((prev) => prev.filter((d) => !isMyDraft(d, albumId)));
      },

      clearMine: async () => {
        await call(() => api('/reviews/mine', { method: 'DELETE', token }));
        setReviews((prev) => prev.filter((r) => r.userId !== currentUserId));
        setDrafts((prev) => prev.filter((d) => d.author !== currentUser));
      },
    };
  }, [reviews, drafts, currentUser, currentUserId, token, reviewsReady, draftsReady, loading, syncError, refresh, call, setReviews, setDrafts]);

  return <ReviewsContext.Provider value={value}>{children}</ReviewsContext.Provider>;
}

export function useReviews() {
  const ctx = useContext(ReviewsContext);
  if (!ctx) {
    throw new Error('useReviews precisa ser usado dentro de um ReviewsProvider');
  }
  return ctx;
}
