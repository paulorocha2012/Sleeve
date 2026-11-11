import React, { useState } from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radius } from '@/theme/colors';
import { coverUrl } from '@/services/musicbrainz';

interface AlbumCoverProps {
  /** MBID do álbum — é dele que sai o endereço da capa. */
  albumId: string;
  /** Usado para a letra que aparece enquanto a capa carrega (ou se não houver capa). */
  title: string;
  size?: number;
  style?: ViewStyle;
  /**
   * Quando true, não define width/height fixos: o tamanho passa a ser
   * ditado pelo `style` (ex.: flex + aspectRatio), usado na grade
   * responsiva do Perfil. `size` continua definindo o tamanho da letra.
   */
  fill?: boolean;
}

/**
 * Capa do álbum vinda da Cover Art Archive (Etapa 6).
 *
 * Por baixo fica sempre a inicial do título: ela aparece enquanto a imagem
 * carrega, sem internet ou quando o álbum não tem capa cadastrada (404 →
 * `onError`). A imagem é decorativa, então fica escondida do leitor de tela
 * (o título sempre aparece em texto ao lado).
 */
export function AlbumCover({ albumId, title, size = 52, style, fill = false }: AlbumCoverProps) {
  const [failedId, setFailedId] = useState<string | null>(null);
  const failed = failedId === albumId;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.base,
        !fill && { width: size, height: size },
        { borderRadius: size >= 64 ? radius.md : radius.sm },
        style,
      ]}
    >
      <Text style={[styles.letter, { fontSize: size * 0.34 }]} allowFontScaling={false}>
        {title.trim().charAt(0).toUpperCase()}
      </Text>
      {!failed && (
        <Image
          source={{ uri: coverUrl(albumId, size > 100 ? 500 : 250) }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={() => setFailedId(albumId)}
        />
      )}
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
  letter: {
    fontWeight: '700',
    color: colors.text,
    opacity: 0.85,
  },
});
