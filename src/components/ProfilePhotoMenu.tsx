import React, { useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, radius, spacing, touch, typography } from '@/theme/colors';
import { useProfilePhoto } from '@/state/ProfilePhotoContext';
import { useFeedback } from '@/feedback/FeedbackContext';
import { PhotoSource } from '@/services/photoPicker';
import { ConfirmDialog } from './ConfirmDialog';

interface ProfilePhotoMenuProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * O iOS não abre a câmera/galeria enquanto o menu (Modal) ainda está
 * fechando. Esperamos a animação terminar antes de chamar o recurso nativo.
 */
const CLOSE_ANIMATION_MS = 400;

/**
 * Menu da foto de perfil (Perfil e Configurações). Fica embaixo da tela,
 * perto do polegar: Tirar foto, Escolher da galeria, Remover foto, Cancelar.
 *
 * É aqui que cada resultado do recurso nativo vira uma resposta na tela
 * (ver `PickResult` em services/photoPicker.ts).
 */
export function ProfilePhotoMenu({ visible, onClose }: ProfilePhotoMenuProps) {
  const { photoUri, choosePhoto, removePhoto } = useProfilePhoto();
  const { showFeedback } = useFeedback();
  const insets = useSafeAreaInsets();
  /** Permissão da câmera negada: guarda se o sistema ainda deixa pedir de novo. */
  const [denied, setDenied] = useState<{ canAskAgain: boolean } | null>(null);

  function choose(source: PhotoSource) {
    onClose();
    setTimeout(async () => {
      const result = await choosePhoto(source);
      switch (result.status) {
        case 'ok':
          showFeedback('Foto de perfil atualizada', 'success');
          break;
        case 'canceled':
          break; // a pessoa desistiu: nada muda, nada a avisar
        case 'denied':
          setDenied({ canAskAgain: result.canAskAgain });
          break;
        case 'unavailable':
          showFeedback('A câmera não está disponível neste aparelho. Escolha uma foto da galeria.', 'error');
          break;
        case 'error':
          showFeedback(result.message, 'error');
          break;
      }
    }, CLOSE_ANIMATION_MS);
  }

  return (
    <>
      <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Fechar menu" accessibilityRole="button">
          <Pressable
            style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }]}
            accessibilityViewIsModal
            accessible={false}
            onPress={() => undefined}
          >
            <Text style={styles.title} accessibilityRole="header">
              Foto de perfil
            </Text>
            <Option icon="camera" label="Tirar foto" onPress={() => choose('camera')} />
            <Option icon="image" label="Escolher da galeria" onPress={() => choose('library')} />
            {photoUri && (
              <Option
                icon="trash-2"
                label="Remover foto"
                danger
                onPress={() => {
                  onClose();
                  removePhoto();
                  showFeedback('Foto removida', 'info');
                }}
              />
            )}
            <Option icon="x" label="Cancelar" onPress={onClose} />
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialog
        visible={denied !== null}
        title="Sem acesso à câmera"
        message={
          denied?.canAskAgain
            ? 'Para tirar a foto, o Sleeve precisa da sua permissão para usar a câmera. Você também pode escolher uma foto da galeria.'
            : 'O acesso à câmera foi negado. Para liberar, abra os Ajustes do aparelho e permita a câmera para o app. Enquanto isso, você pode escolher uma foto da galeria.'
        }
        confirmLabel={denied?.canAskAgain ? 'Pedir de novo' : 'Abrir Ajustes'}
        cancelLabel="Agora não"
        onCancel={() => setDenied(null)}
        onConfirm={() => {
          const canAskAgain = denied?.canAskAgain;
          setDenied(null);
          if (canAskAgain) {
            choose('camera');
          } else {
            Linking.openSettings().catch(() => showFeedback('Não foi possível abrir os Ajustes.', 'error'));
          }
        }}
      />
    </>
  );
}

function Option({
  icon,
  label,
  danger,
  onPress,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  danger?: boolean;
  onPress: () => void;
}) {
  const color = danger ? colors.danger : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
    >
      <Feather name={icon} size={20} color={color} />
      <Text style={[styles.optionLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: colors.scrim,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg + 6,
    borderTopRightRadius: radius.lg + 6,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  title: {
    fontSize: typography.small,
    fontWeight: '700',
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.primary,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  optionPressed: {
    backgroundColor: colors.pressed,
  },
  optionLabel: {
    fontSize: typography.bodyLarge,
    fontWeight: '600',
  },
});
