import React, { useRef } from 'react';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CompositeNavigationProp, useNavigation, useScrollToTop } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AlbumCover } from '@/components/AlbumCover';
import { VerdictBadge } from '@/components/VerdictBadge';
import { EmptyState } from '@/components/EmptyState';
import { colors, radius, spacing, typography } from '@/theme/colors';
import { useReviews } from '@/state/ReviewsContext';
import { MainTabParamList, RootStackParamList, Review } from '@/types';

type FeedNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Feed'>,
  NativeStackNavigationProp<RootStackParamList>
>;

/**
 * Tela "Feed" (aba 1): avaliações mais recentes de todos os usuários, vindas
 * do backend (Etapa 5). Puxar a lista para baixo busca de novo; se o servidor
 * não responder, um aviso no topo mostra o erro e o feed salvo continua visível.
 * Cada cartão inteiro é tocável e leva ao Detalhe do álbum. Tocar de novo
 * na aba Feed já ativa rola a lista de volta ao topo (`useScrollToTop`).
 */
export function FeedScreen() {
  const navigation = useNavigation<FeedNavigation>();
  const { reviews, currentUserId, loading, syncError, refresh } = useReviews();
  const listRef = useRef<FlatList<Review>>(null);
  // Cast necessário: no React 19, useRef(null) vira RefObject<T | null>,
  // mas o tipo do useScrollToTop (React Navigation 6) espera RefObject<T>.
  useScrollToTop(listRef as React.RefObject<FlatList<Review>>);

  return (
    <ScreenContainer noPadding edges={['top']}>
      <View style={styles.header}>
        <ScreenHeader title="Feed" variant="large" />
      </View>
      <FlatList
        ref={listRef}
        data={reviews}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} colors={[colors.accent]} tintColor={colors.accent} />}
        ListHeaderComponent={
          syncError ? (
            <Pressable
              onPress={refresh}
              accessibilityRole="button"
              accessibilityLabel={`${syncError} Toque para tentar de novo.`}
              style={({ pressed }) => [styles.errorBanner, pressed && styles.errorBannerPressed]}
            >
              <Feather name="wifi-off" size={18} color={colors.danger} />
              <Text style={styles.errorText}>{syncError}</Text>
              <Text style={styles.errorRetry}>Tentar de novo</Text>
            </Pressable>
          ) : undefined
        }
        renderItem={({ item }) => (
          <ReviewCard
            review={item}
            isMine={item.userId === currentUserId}
            onPress={() => navigation.navigate('AlbumDetail', { albumId: item.albumId, album: item.album })}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="music"
            title="Nenhuma avaliação ainda"
            message="Quando alguém avaliar um álbum, a avaliação aparece aqui. Que tal começar?"
            actionLabel="Buscar um álbum"
            onAction={() => navigation.navigate('Buscar')}
          />
        }
      />
    </ScreenContainer>
  );
}

function ReviewCard({ review, isMine, onPress }: { review: Review; isMine: boolean; onPress: () => void }) {
  // Resumo do álbum que veio junto com a avaliação (Etapa 6).
  const album = review.album;
  if (!album) return null;

  const author = isMine ? 'você' : review.author;
  const verdict = review.verdict === 'gostei' ? 'gostou' : 'não gostou';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${album.title}, de ${album.artist}. Avaliado por ${author}: ${verdict}. ${review.text}`}
      accessibilityHint="Abre o detalhe do álbum"
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cardHeader}>
        <AlbumCover albumId={album.id} title={album.title} size={48} />
        <View style={styles.cardHeaderInfo}>
          <Text style={styles.albumTitle} numberOfLines={2}>
            {album.title}
          </Text>
          <Text style={styles.albumSubtitle} numberOfLines={2}>
            {album.artist} · avaliado por {isMine ? 'você' : review.author}
          </Text>
        </View>
        <VerdictBadge verdict={review.verdict} />
      </View>
      <Text style={styles.reviewText} numberOfLines={3}>
        {review.text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    minHeight: 48,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerSurface,
  },
  errorBannerPressed: {
    backgroundColor: colors.pressed,
  },
  errorText: {
    flex: 1,
    fontSize: typography.small,
    color: colors.text,
  },
  errorRetry: {
    fontSize: typography.small,
    fontWeight: '700',
    color: colors.accentStrong,
    textDecorationLine: 'underline',
  },
  header: {
    paddingHorizontal: 20,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardPressed: {
    backgroundColor: colors.pressed,
    borderColor: colors.accent,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cardHeaderInfo: {
    flex: 1,
    minWidth: 0,
  },
  albumTitle: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.text,
  },
  albumSubtitle: {
    fontSize: typography.small,
    color: colors.textMuted,
    marginTop: 2,
  },
  reviewText: {
    fontSize: typography.body - 1,
    color: colors.text,
    lineHeight: 20,
  },
});
