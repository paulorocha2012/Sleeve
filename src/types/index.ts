export type Verdict = 'gostei' | 'nao_gostei';

export type AlbumType = 'Álbum' | 'EP';

/**
 * Álbum ou EP. Desde a Etapa 6 vem do MusicBrainz: `id` é o MBID do
 * release-group (ex.: "6e335887-60ba-38f0-95af-fae7774336bf"). A capa não é
 * guardada aqui: sai da Cover Art Archive a partir do mesmo id.
 */
export interface Album {
  id: string;
  title: string;
  /** Nome como aparece no disco (ex.: "Milton Nascimento & Lô Borges"). */
  artist: string;
  /** null quando o MusicBrainz não tem a data de lançamento. */
  year: number | null;
  type: AlbumType;
}

/** Uma faixa da lista de faixas (Etapa 6). */
export interface Track {
  id: string;
  /** Número impresso no disco ("1", "A1"...). */
  number: string;
  title: string;
  /** Duração em milissegundos (null se o MusicBrainz não souber). */
  length: number | null;
}

/** Um disco (CD, lado de vinil...) com as faixas dele. */
export interface Disc {
  position: number;
  format: string | null;
  tracks: Track[];
}

export interface Review {
  id: string;
  albumId: string;
  /**
   * Resumo do álbum enviado junto ao publicar (Etapa 6). Assim o feed mostra
   * título e artista sem precisar consultar o MusicBrainz para cada cartão.
   */
  album: Album;
  /** Id da conta no backend (quem pode editar/apagar). */
  userId: string;
  /** Nome exibido no feed. */
  author: string;
  verdict: Verdict;
  text: string;
  /** Datas em ISO 8601 (ex.: "2026-10-21T23:10:00.000Z"). */
  createdAt: string;
  updatedAt?: string;
}

/** Avaliação começada e ainda não publicada. Fica salva para não se perder se o app fechar. */
export interface Draft {
  albumId: string;
  author: string;
  verdict: Verdict | null;
  text: string;
  updatedAt: string;
}

/** Uma escuta registrada pelo botão "Ouvi hoje". */
export interface Listen {
  id: string;
  albumId: string;
  user: string;
  date: string;
}

/** Álbum guardado para ouvir depois. */
export interface WantItem {
  albumId: string;
  user: string;
  addedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

/** O que o backend devolve no login/cadastro e fica salvo no aparelho. */
export interface Session {
  user: User;
  token: string;
}

/** Login/SignUp só existem sem sessão; o resto só com sessão (ver RootNavigator). */
export type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  Main: undefined;
  /** `album` (opcional) já mostra o cabeçalho enquanto o MusicBrainz responde. */
  AlbumDetail: { albumId: string; album?: Album };
  /** Com `reviewId`, a tela abre em modo de edição. */
  NewReview: { albumId: string; reviewId?: string };
  Settings: undefined;
};

export type MainTabParamList = {
  Feed: undefined;
  Buscar: undefined;
  Perfil: undefined;
};
