import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { KEYS } from '@/storage/storage';
import { usePersistentState } from '@/storage/usePersistentState';
import { useAuth } from '@/state/AuthContext';
import { PhotoSource, PickResult, deletePhoto, pickPhoto } from '@/services/photoPicker';

interface ProfilePhotoContextValue {
  /** Foto da conta logada (endereço do arquivo no aparelho) ou null = mostrar as iniciais. */
  photoUri: string | null;
  /** Abre a câmera ou a galeria; se der certo, troca a foto em todas as telas. */
  choosePhoto: (source: PhotoSource) => Promise<PickResult>;
  removePhoto: () => void;
  /** Chamado quando o <Image> não consegue abrir o arquivo (ele sumiu do aparelho). */
  forgetBrokenPhoto: () => void;
}

const ProfilePhotoContext = createContext<ProfilePhotoContextValue | undefined>(undefined);

/**
 * Estado global da Etapa 7: a foto de perfil.
 *
 * Global porque quatro telas usam a mesma foto — Perfil, Configurações, Feed
 * (nas suas avaliações) e Nova avaliação. Trocou em uma, todas atualizam.
 *
 * Fica salva só no aparelho (`sleeve:fotos-perfil`), uma por conta:
 * `{ [userId]: endereçoDoArquivo }`. Quem entra com outra conta no mesmo
 * celular não herda a foto.
 */
export function ProfilePhotoProvider({ children }: { children: React.ReactNode }) {
  const [photos, setPhotos] = usePersistentState<Record<string, string>>(KEYS.profilePhotos, {});
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const photoUri = (userId && photos[userId]) || null;

  /** Troca (ou apaga, com `uri = null`) a foto da conta logada. */
  const replace = useCallback(
    (uri: string | null) => {
      if (!userId) return;
      const old = photos[userId];
      if (old && old !== uri) deletePhoto(old); // não deixa a foto antiga ocupando espaço
      setPhotos((prev) => {
        const { [userId]: _removed, ...rest } = prev;
        return uri ? { ...rest, [userId]: uri } : rest;
      });
    },
    [userId, photos, setPhotos],
  );

  const choosePhoto = useCallback(
    async (source: PhotoSource) => {
      const result = await pickPhoto(source);
      if (result.status === 'ok') replace(result.uri);
      return result;
    },
    [replace],
  );

  const removePhoto = useCallback(() => replace(null), [replace]);

  const value = useMemo(
    () => ({ photoUri, choosePhoto, removePhoto, forgetBrokenPhoto: removePhoto }),
    [photoUri, choosePhoto, removePhoto],
  );

  return <ProfilePhotoContext.Provider value={value}>{children}</ProfilePhotoContext.Provider>;
}

export function useProfilePhoto() {
  const ctx = useContext(ProfilePhotoContext);
  if (!ctx) {
    throw new Error('useProfilePhoto precisa ser usado dentro de um ProfilePhotoProvider');
  }
  return ctx;
}
