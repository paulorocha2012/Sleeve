import React, { useMemo, useState } from 'react';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/ScreenContainer';
import { ScreenHeader } from '@/components/ScreenHeader';
import { AlbumCover } from '@/components/AlbumCover';
import { ChipGroup } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { ProfileSummary } from '@/components/ProfileSummary';
import { Avatar } from '@/components/Avatar';
import { ProfilePhotoMenu } from '@/components/ProfilePhotoMenu';
import { colors, radius, spacing, typography } from '@/theme/colors';
import { useReviews } from '@/state/ReviewsContext';
import { useAuth } from '@/state/AuthContext';
import { useDiary } from '@/state/DiaryContext';
import { useAlbums } from '@/state/AlbumsContext';
import { useProfilePhoto } from '@/state/ProfilePhotoContext';
import { Album, MainTabParamList, RootStackParamList } from '@/types';

type ProfileNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Perfil'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type FilterOption = 'Gostei' | 'Não gostei' | 'Quero ouvir';
const FILTERS: readonly FilterOption[] = ['Gostei', 'Não gostei', 'Quero ouvir'];

interface GridItem {
  key: string;
  /** Sem álbum = espaço vazio que completa a última linha da grade. */
  album?: Album;
  /** Rótulo do leitor de tela. */
  description: string;
}

/**
 * Perfil (aba 3): números do usuário, resumo visual e uma grade de capas
 * filtrada por "Gostei", "Não gostei" ou "Quero ouvir". Cada capa abre o
 * Detalhe do álbum; a engrenagem abre Configurações.
 */
export function ProfileScreen() {
  const navigation = useNavigation<ProfileNavigation>();
  const { reviews, currentUser, currentUserId } = useReviews();
  const { user } = useAuth();
  const { myListens, myWantList } = useDiary();
  const { getAlbum } = useAlbums();
  const { width } = useWindowDimensions();
  const [filter, setFilter] = useState<FilterOption>('Gostei');
  const { photoUri, forgetBrokenPhoto } = useProfilePhoto();
  const [photoMenu, setPhotoMenu] = useState(false);

  const myReviews = useMemo(() => reviews.filter((r) => r.userId === currentUserId), [reviews, currentUserId]);

  const gridItems = useMemo<GridItem[]>(() => {
    if (filter === 'Quero ouvir') {
      return myWantList.flatMap((w) => {
        const album = getAlbum(w.albumId);
        return album ? [{ key: `w-${w.albumId}`, album, description: 'Na sua lista Quero ouvir.' }] : [];
      });
    }
    const verdict = filter === 'Gostei' ? 'gostei' : 'nao_gostei';
    return myReviews
      .filter((r) => r.verdict === verdict)
      .flatMap((r) => {
        const album = r.album;
        const description = verdict === 'gostei' ? 'Você gostou.' : 'Você não gostou.';
        return album ? [{ key: r.id, album, description }] : [];
      });
  }, [filter, myReviews, myWantList, getAlbum]);

  // Grade responsiva: mais colunas conforme a largura disponível da tela.
  const numColumns = width >= 900 ? 5 : width >= 600 ? 4 : 3;
  // Completa a última linha com espaços vazios, senão uma capa sozinha
  // esticaria até ocupar a largura toda.
  const fillers = (numColumns - (gridItems.length % numColumns)) % numColumns;
  const gridData: GridItem[] =
    gridItems.length === 0
      ? []
      : [...gridItems, ...Array.from({ length: fillers }, (_, i) => ({ key: `vazio-${i}`, description: '' }))];
  return (
    <ScreenContainer edges={['top']}>
      <FlatList
        key={numColumns}
        data={gridData}
        numColumns={numColumns}
        keyExtractor={(item) => item.key}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.grid}
        ListHeaderComponent={
          <View>
            <ScreenHeader
              title="Perfil"
              variant="large"
              right={{
                icon: 'settings',
                accessibilityLabel: 'Configurações',
                accessibilityHint: 'Abre as configurações da conta',
                onPress: () => navigation.navigate('Settings'),
              }}
            />

            <View style={styles.identity}>
              <Pressable
                onPress={() => setPhotoMenu(true)}
                accessibilityRole="button"
                accessibilityLabel={photoUri ? 'Trocar foto de perfil' : 'Adicionar foto de perfil'}
                accessibilityHint="Abre as opções de câmera e galeria"
                style={({ pressed }) => [styles.avatarButton, pressed && styles.avatarPressed]}
              >
                <Avatar name={currentUser} uri={photoUri} size={76} onError={forgetBrokenPhoto} />
                <View style={styles.cameraBadge}>
                  <Feather name="camera" size={14} color={colors.onAccent} />
                </View>
              </Pressable>
              <View accessible accessibilityLabel={`${currentUser}, ${user?.email ?? ''}`}>
                <Text style={styles.name}>{currentUser}</Text>
                <Text style={styles.handle}>{user?.email}</Text>
              </View>
            </View>

            <View
              style={styles.stats}
              accessible
              accessibilityLabel={`${myReviews.length} avaliações, ${myListens.length} escutas, ${myWantList.length} álbuns em Quero ouvir`}
            >
              <Stat value={myReviews.length} label="avaliações" />
              <Stat value={myListens.length} label="escutas" accent />
              <Stat value={myWantList.length} label="quero ouvir" />
            </View>

            <ProfileSummary reviews={myReviews} listens={myListens} />

            <ChipGroup
              label="Filtrar seus álbuns"
              options={FILTERS}
              value={filter}
              onChange={setFilter}
              style={styles.filters}
            />
          </View>
        }
        renderItem={({ item }) => {
          const album = item.album;
          if (!album) return <View style={styles.gridItem} importantForAccessibility="no" />;
          return (
          <Pressable
            onPress={() => navigation.navigate('AlbumDetail', { albumId: album.id, album })}
            accessibilityRole="button"
            accessibilityLabel={`${album.title}, de ${album.artist}. ${item.description}`}
            accessibilityHint="Abre o detalhe do álbum"
            style={({ pressed }) => [styles.gridItem, pressed && styles.gridItemPressed]}
          >
            <AlbumCover albumId={album.id} title={album.title} size={40} fill style={styles.gridCover} />
            <Text style={styles.gridTitle} numberOfLines={1}>
              {album.title}
            </Text>
          </Pressable>
          );
        }}
        ListEmptyComponent={
          filter === 'Quero ouvir' ? (
            <EmptyState
              icon="bookmark"
              title="Sua lista está vazia"
              message="No detalhe de um álbum, toque em “Quero ouvir” para guardar ele aqui."
              actionLabel="Buscar um álbum"
              onAction={() => navigation.navigate('Buscar')}
            />
          ) : (
            <EmptyState
              icon={filter === 'Gostei' ? 'thumbs-up' : 'thumbs-down'}
              title={myReviews.length === 0 ? 'Você ainda não avaliou nada' : `Nada em “${filter}”`}
              message={
                myReviews.length === 0
                  ? 'Busque um álbum e diga se gostou ou não — ele aparece aqui.'
                  : `Você não marcou nenhum álbum como “${filter.toLowerCase()}” ainda.`
              }
              actionLabel={myReviews.length === 0 ? 'Buscar um álbum' : undefined}
              onAction={() => navigation.navigate('Buscar')}
            />
          )
        }
      />
      <ProfilePhotoMenu visible={photoMenu} onClose={() => setPhotoMenu(false)} />
    </ScreenContainer>
  );
}

function Stat({ value, label, accent }: { value: number; label: string; accent?: boolean }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, accent && { color: colors.accentStrong }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  identity: {
    alignItems: 'center',
  },
  avatarButton: {
    padding: 4,
    borderRadius: 44,
    marginBottom: spacing.sm,
  },
  avatarPressed: {
    opacity: 0.7,
  },
  /** Bolinha com a câmera: mostra que a foto pode ser tocada. */
  cameraBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    textAlign: 'center',
    fontSize: typography.title - 2,
    fontWeight: '700',
    color: colors.text,
  },
  handle: {
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: typography.small + 1,
    marginBottom: spacing.lg,
  },
  stats: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    marginBottom: spacing.lg,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: typography.title - 2,
    fontWeight: '700',
    color: colors.text,
  },
  statLabel: {
    fontSize: typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  filters: {
    marginBottom: spacing.md,
  },
  grid: {
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },
  gridRow: {
    gap: spacing.sm,
  },
  gridItem: {
    flex: 1,
    gap: 4,
    padding: 4,
    borderRadius: radius.md,
  },
  gridItemPressed: {
    backgroundColor: colors.pressed,
  },
  gridCover: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.md,
  },
  gridTitle: {
    fontSize: typography.caption,
    color: colors.text,
    fontWeight: '600',
  },
});
