import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typography } from '@/theme/colors';

/**
 * Estado "carregando" de uma consulta ao MusicBrainz (Etapa 6). O texto é
 * anunciado pelo leitor de tela (`accessibilityLiveRegion`), então quem não
 * vê o indicador também sabe que algo está acontecendo.
 */
export function LoadingState({ message, compact = false }: { message: string; compact?: boolean }) {
  return (
    <View style={[styles.container, compact && styles.compact]} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.accent} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
  },
  compact: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
  },
  text: {
    fontSize: typography.small + 1,
    color: colors.textMuted,
  },
});
