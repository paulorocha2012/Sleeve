import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, touch, typography } from '@/theme/colors';
import { RequestState } from '@/services/useRequest';
import { formatDuration } from '@/utils/date';
import { Disc } from '@/types';
import { LoadingState } from './LoadingState';
import { InlineError } from './InlineError';

/** Quantas faixas aparecem antes de "Mostrar todas". */
const PREVIEW = 6;

interface TrackListProps {
  state: RequestState<Disc[]>;
  onRetry: () => void;
}

/**
 * Lista de faixas do álbum, vinda do MusicBrainz (Etapa 6). Mostra um
 * estado para cada momento da consulta: carregando, erro (com "Tentar de
 * novo"), sem faixas cadastradas e a lista. Álbuns com mais de um disco
 * (ex.: vinil duplo) ganham um subtítulo "Disco 1", "Disco 2"...
 */
export function TrackList({ state, onRetry }: TrackListProps) {
  const [showAll, setShowAll] = useState(false);

  if (state.status === 'idle' || state.status === 'loading') {
    return <LoadingState message="Carregando faixas…" compact />;
  }
  if (state.status === 'error') {
    return <InlineError message={state.message} onRetry={onRetry} />;
  }
  if (state.status === 'empty') {
    return <Text style={styles.empty}>O MusicBrainz ainda não tem a lista de faixas deste álbum.</Text>;
  }

  const discs = state.data;
  const total = discs.reduce((sum, d) => sum + d.tracks.length, 0);
  const totalMs = discs.reduce((sum, d) => sum + d.tracks.reduce((s, t) => s + (t.length ?? 0), 0), 0);
  const minutes = Math.round(totalMs / 60000);

  const visible = showAll ? discs : firstTracks(discs, PREVIEW);

  return (
    <View>
      <Text style={styles.summary}>
        {total === 1 ? '1 faixa' : `${total} faixas`}
        {minutes > 0 ? ` · ${minutes} min` : ''}
      </Text>

      {visible.map((disc) => (
        <View key={disc.position}>
          {discs.length > 1 && (
            <Text style={styles.discLabel}>
              Disco {disc.position}
              {disc.format ? ` · ${disc.format}` : ''}
            </Text>
          )}
          {disc.tracks.map((track) => (
            <View
              key={`${disc.position}-${track.id}`}
              style={styles.row}
              accessible
              accessibilityLabel={`Faixa ${track.number}: ${track.title}${track.length ? `, ${formatDuration(track.length)}` : ''}`}
            >
              <Text style={styles.number}>{track.number}</Text>
              <Text style={styles.title} numberOfLines={2}>
                {track.title}
              </Text>
              <Text style={styles.length}>{track.length ? formatDuration(track.length) : '–'}</Text>
            </View>
          ))}
        </View>
      ))}

      {total > PREVIEW && (
        <Pressable
          onPress={() => setShowAll((v) => !v)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.more, pressed && styles.morePressed]}
        >
          <Text style={styles.moreLabel}>{showAll ? 'Mostrar menos' : `Mostrar todas (${total})`}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Corta a lista nas primeiras `limit` faixas, mesmo que atravesse discos. */
export function firstTracks(discs: Disc[], limit: number): Disc[] {
  const result: Disc[] = [];
  let left = limit;
  for (const disc of discs) {
    if (left <= 0) break;
    const tracks = disc.tracks.slice(0, left);
    left -= tracks.length;
    result.push({ ...disc, tracks });
  }
  return result;
}

const styles = StyleSheet.create({
  summary: {
    fontSize: typography.small,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  discLabel: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 40,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  number: {
    width: 24,
    fontSize: typography.small,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  title: {
    flex: 1,
    fontSize: typography.body - 1,
    color: colors.text,
  },
  length: {
    fontSize: typography.small,
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  empty: {
    fontSize: typography.body - 1,
    color: colors.textMuted,
  },
  more: {
    alignSelf: 'flex-start',
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  morePressed: {
    backgroundColor: colors.pressed,
  },
  moreLabel: {
    fontSize: typography.small + 1,
    fontWeight: '700',
    color: colors.accentStrong,
  },
});
