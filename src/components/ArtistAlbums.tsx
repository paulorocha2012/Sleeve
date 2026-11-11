import React from 'react';
import { FlatList, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, spacing, typography } from '@/theme/colors';
import { RequestState } from '@/services/useRequest';
import { Album } from '@/types';
import { AlbumCover } from './AlbumCover';
import { LoadingState } from './LoadingState';
import { InlineError } from './InlineError';

const CARD = 104;

interface ArtistAlbumsProps {
  artistName: string;
  state: RequestState<Album[]>;
  onRetry: () => void;
  onOpen: (album: Album) => void;
}

/**
 * Faixa horizontal com outros álbuns/EPs do mesmo artista (Etapa 6),
 * do mais novo para o mais antigo. Cada capa abre o Detalhe daquele álbum.
 */
export function ArtistAlbums({ artistName, state, onRetry, onOpen }: ArtistAlbumsProps) {
  if (state.status === 'idle' || state.status === 'loading') {
    return <LoadingState message={`Buscando mais de ${artistName}…`} compact />;
  }
  if (state.status === 'error') {
    return <InlineError message={state.message} onRetry={onRetry} />;
  }
  if (state.status === 'empty') {
    return <Text style={styles.empty}>Nenhum outro álbum ou EP de {artistName} no MusicBrainz.</Text>;
  }

  return (
    <FlatList
      horizontal
      data={state.data}
      keyExtractor={(item) => item.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => onOpen(item)}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}, ${item.type}${item.year ? `, ${item.year}` : ''}`}
          accessibilityHint="Abre o detalhe do álbum"
          style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        >
          <AlbumCover albumId={item.id} title={item.title} size={CARD - 8} />
          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.meta}>{[item.year, item.type].filter(Boolean).join(' · ')}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.xs,
  },
  card: {
    width: CARD,
    padding: 4,
    gap: 4,
    borderRadius: radius.md,
  },
  cardPressed: {
    backgroundColor: colors.pressed,
  },
  title: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
  meta: {
    fontSize: typography.caption,
    color: colors.textMuted,
  },
  empty: {
    fontSize: typography.body - 1,
    color: colors.textMuted,
  },
});
