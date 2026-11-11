import React, { createContext, useContext, useMemo } from 'react';
import { Album } from '@/types';
import { KEYS } from '@/storage/storage';
import { usePersistentState } from '@/storage/usePersistentState';
import { seedAlbums } from '@/data/seed';

interface AlbumsContextValue {
  /** Álbum já visto neste aparelho (ou undefined se nunca foi aberto). */
  getAlbum: (albumId: string) => Album | undefined;
  /** Guarda (ou atualiza) os dados de um álbum. */
  rememberAlbum: (album: Album) => void;
}

const AlbumsContext = createContext<AlbumsContextValue | undefined>(undefined);

/**
 * Álbuns já abertos no app, guardados por id em `sleeve:albuns` (Etapa 6).
 *
 * Escutas, "Quero ouvir" e rascunhos guardam só o id do álbum. Para o Perfil
 * mostrar título e artista sem consultar o MusicBrainz a cada abertura, o
 * Detalhe do álbum grava aqui os dados que recebeu.
 */
export function AlbumsProvider({ children }: { children: React.ReactNode }) {
  const [albums, setAlbums] = usePersistentState<Record<string, Album>>(KEYS.albums, seedAlbums);

  const value = useMemo<AlbumsContextValue>(
    () => ({
      getAlbum: (albumId) => albums[albumId],
      rememberAlbum: (album) => {
        setAlbums((prev) => {
          const old = prev[album.id];
          const same =
            old && old.title === album.title && old.artist === album.artist && old.year === album.year && old.type === album.type;
          return same ? prev : { ...prev, [album.id]: album };
        });
      },
    }),
    [albums, setAlbums],
  );

  return <AlbumsContext.Provider value={value}>{children}</AlbumsContext.Provider>;
}

export function useAlbums() {
  const ctx = useContext(AlbumsContext);
  if (!ctx) {
    throw new Error('useAlbums precisa ser usado dentro de um AlbumsProvider');
  }
  return ctx;
}
