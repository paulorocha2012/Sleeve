import React from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors } from '@/theme/colors';

interface AvatarProps {
  name: string;
  /** Foto da pessoa; sem foto (ou se ela não abrir) ficam as iniciais. */
  uri?: string | null;
  size?: number;
  style?: ViewStyle;
  /** O arquivo da foto não abriu (foi apagado do aparelho, por exemplo). */
  onError?: () => void;
}

/** "Paulo Rocha" → "PR". */
export function initialsOf(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * Círculo com a foto de perfil (Etapa 7). Mesma ideia do `AlbumCover`: as
 * iniciais ficam por baixo e a foto por cima. É decorativo para o leitor de
 * tela — o nome sempre aparece em texto ao lado.
 */
export function Avatar({ name, uri, size = 40, style, onError }: AvatarProps) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.base, { width: size, height: size, borderRadius: size / 2 }, style]}
    >
      <Text style={[styles.initials, { fontSize: size * 0.34 }]} allowFontScaling={false}>
        {initialsOf(name)}
      </Text>
      {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={onError} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: {
    fontWeight: '700',
    color: colors.text,
  },
});
