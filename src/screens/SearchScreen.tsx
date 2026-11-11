import React, { useEffect, useRef, useState } from 'react';
import { CompositeNavigationProp, useNavigation, useScrollToTop } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FlatList, StyleSheet, Text, type TextInputInstance } from 'react-native';
import { ScreenContainer } from '@/components/ScreenContainer';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SearchField } from '@/components/SearchField';
import { AlbumListItem } from '@/components/AlbumListItem';
import { ChipGroup } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { LoadingState } from '@/components/LoadingState';
import { colors, spacing, typography } from '@/theme/colors';
import { searchAlbums } from '@/services/musicbrainz';
import { useRequest } from '@/services/useRequest';
import { Album, AlbumType, MainTabParamList, RootStackParamList } from '@/types';

type SearchNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Buscar'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type FilterOption = 'Todos' | AlbumType;
const FILTERS: readonly FilterOption[] = ['Todos', 'Álbum', 'EP'];
/** Menos que isso devolve milhares de resultados sem sentido. */
const MIN_CHARS = 2;
/** Espera a pessoa parar de digitar antes de consultar o MusicBrainz. */
const SEARCH_DELAY_MS = 600;

/**
 * Tela "Buscar" (aba 2): busca álbuns e EPs no MusicBrainz (Etapa 6) pelo
 * título ou artista, com filtro por tipo. A consulta só sai 600 ms depois
 * da última tecla, e a tela mostra um estado para cada momento: nada
 * digitado, carregando, erro (com "Tentar de novo"), nenhum resultado e a
 * lista. A contagem de resultados é uma região "viva" — o leitor de tela
 * anuncia "3 resultados" sempre que ela muda, sem o usuário precisar
 * navegar até a lista para saber se a busca achou algo.
 *
 * Zona do polegar: o campo de busca fica no topo (zona da dor, difícil de
 * alcançar com uma mão). Para o usuário não precisar esticar o dedo até
 * lá, tocar na aba "Buscar" — que fica na zona natural, embaixo — já foca
 * o campo e abre o teclado. Voltar do Detalhe para esta aba não reabre o
 * teclado (só o toque na aba faz isso), para não atrapalhar a leitura dos
 * resultados.
 */
export function SearchScreen() {
  const navigation = useNavigation<SearchNavigation>();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterOption>('Todos');
  const [term, setTerm] = useState('');
  const listRef = useRef<FlatList<Album>>(null);
  const inputRef = useRef<TextInputInstance>(null);
  // Cast necessário: no React 19, useRef(null) vira RefObject<T | null>,
  // mas o tipo do useScrollToTop (React Navigation 6) espera RefObject<T>.
  useScrollToTop(listRef as React.RefObject<FlatList<Album>>);

  useEffect(() => {
    // Primeira visita: a aba é montada só depois do toque, então o
    // listener abaixo ainda não existia — foca ao montar.
    const first = setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearTimeout(first);
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', () => {
      // Espera a troca de aba terminar antes de focar.
      setTimeout(() => inputRef.current?.focus(), 150);
    });
    return unsubscribe;
  }, [navigation]);

  // Debounce: só atualiza o termo buscado quando a pessoa para de digitar.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const search = useRequest(term.length >= MIN_CHARS ? () => searchAlbums(term, filter) : null, [term, filter]);
  const results = search.status === 'success' ? search.data : [];

  const hasFilters = query.length > 0 || filter !== 'Todos';
  const clear = () => {
    setQuery('');
    setTerm('');
    setFilter('Todos');
  };

  /** O que aparece no lugar da lista em cada estado da busca. */
  function renderStatus() {
    switch (search.status) {
      case 'idle':
        return (
          <EmptyState
            icon="search"
            title="Busque um álbum ou EP"
            message="Digite pelo menos 2 letras do título ou do nome do artista. Os resultados vêm do MusicBrainz."
          />
        );
      case 'loading':
        return <LoadingState message="Buscando no MusicBrainz…" />;
      case 'error':
        return (
          <EmptyState
            icon="wifi-off"
            title="Não foi possível buscar"
            message={search.message}
            actionLabel="Tentar de novo"
            onAction={search.retry}
          />
        );
      default:
        return (
          <EmptyState
            icon="search"
            title="Nada encontrado"
            message={`Nenhum ${filter === 'Todos' ? 'álbum ou EP' : filter.toLowerCase()} com “${term}”. Confira a grafia ou tente o nome do artista.`}
            actionLabel={hasFilters ? 'Limpar busca e filtros' : undefined}
            onAction={clear}
          />
        );
    }
  }

  return (
    <ScreenContainer edges={['top']}>
      <ScreenHeader title="Buscar" variant="large" />
      <SearchField ref={inputRef} value={query} onChangeText={setQuery} />

      <ChipGroup label="Filtrar por tipo" options={FILTERS} value={filter} onChange={setFilter} style={styles.filters} />

      {search.status === 'success' && (
        <Text style={styles.count} accessibilityLiveRegion="polite" accessibilityRole="text">
          {results.length === 1 ? '1 resultado no MusicBrainz' : `${results.length} resultados no MusicBrainz`}
        </Text>
      )}

      <FlatList
        ref={listRef}
        data={results}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <AlbumListItem
            album={item}
            showType
            onPress={() => navigation.navigate('AlbumDetail', { albumId: item.id, album: item })}
          />
        )}
        ListEmptyComponent={renderStatus()}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  filters: {
    marginTop: spacing.md,
  },
  count: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    fontSize: typography.small,
    fontWeight: '600',
    color: colors.textMuted,
  },
  list: {
    paddingBottom: spacing.xxl,
  },
});
