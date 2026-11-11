import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radius, spacing, touch, typography } from '@/theme/colors';

/**
 * Erro dentro de uma seção (ex.: faixas não carregaram), com o botão
 * "Tentar de novo". Menor que o EmptyState, para não empurrar o resto da
 * tela quando só uma parte falhou.
 */
export function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.box} accessibilityLiveRegion="polite">
      <Feather name="wifi-off" size={18} color={colors.danger} />
      <Text style={styles.text}>{message}</Text>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel="Tentar de novo"
        style={({ pressed }) => [styles.retry, pressed && styles.retryPressed]}
      >
        <Text style={styles.retryLabel}>Tentar de novo</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerSurface,
  },
  text: {
    flex: 1,
    minWidth: 160,
    paddingVertical: spacing.sm,
    fontSize: typography.small,
    color: colors.text,
  },
  retry: {
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  retryPressed: {
    backgroundColor: colors.pressed,
  },
  retryLabel: {
    fontSize: typography.small,
    fontWeight: '700',
    color: colors.accentStrong,
  },
});
