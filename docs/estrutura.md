# Estrutura do código — Sleeve

Mapa de onde fica cada coisa e por onde os dados passam. Atualizado a cada
etapa (última revisão: Etapa 8).

## Pastas

```text
App.tsx                      monta os Providers e o navegador
.env.example                 modelo do .env do app (EXPO_PUBLIC_API_URL) — Etapa 8
eslint.config.js             regras do ESLint (análise estática) — Etapa 8
jest.config.js / jest.setup.js  configuração dos testes (app + servidor) — Etapa 8
server/                      backend (Etapa 5) — Node + Express, dividido na Etapa 8
├── index.js                 só lê o .env, abre o banco e liga o servidor (http ou https)
├── .env.example             modelo das variáveis (o .env de verdade fica fora do Git)
├── src/
│   ├── app.js               monta o Express (sem ligar): middlewares + rotas
│   ├── config.js            lê e confere as variáveis de ambiente
│   ├── store.js             lê/grava data.json (ou só memória, nos testes)
│   ├── seed.js              dados de exemplo (senha vem do DEMO_PASSWORD)
│   ├── validation.js        regras de tudo que chega do app
│   ├── security/
│   │   ├── password.js      senha com scrypt (sal:hash)
│   │   ├── tokens.js        token: só o hash SHA-256 + validade
│   │   └── loginLimiter.js  bloqueio depois de várias senhas erradas
│   ├── middleware/
│   │   ├── auth.js          exige token válido (401)
│   │   └── http.js          cabeçalhos de segurança, CORS, log, 404, erros
│   └── routes/
│       ├── auth.js          /auth/signup, /auth/login, /auth/logout
│       └── reviews.js       /reviews (listar, criar, editar, apagar)
└── __tests__/               testes do servidor (supertest)
src/
├── navigation/
│   └── RootNavigator.tsx    todas as rotas; espera os dados carregarem
├── screens/                 uma tela por arquivo
│   ├── LoginScreen.tsx
│   ├── SignUpScreen.tsx
│   ├── FeedScreen.tsx
│   ├── SearchScreen.tsx        busca no MusicBrainz (Etapa 6)
│   ├── AlbumDetailScreen.tsx   faixas, escutas, linha do tempo, "Mais de ..."
│   ├── NewReviewScreen.tsx     nova avaliação, edição e rascunho
│   ├── ProfileScreen.tsx       foto, números, resumo e grade filtrável
│   └── SettingsScreen.tsx      foto de perfil, dados salvos, apagar dados, sair
├── components/              peças visuais reutilizáveis
│   ├── AlbumTimeline.tsx       linha do tempo do Detalhe (Etapa 4)
│   ├── ProfileSummary.tsx      barra + gráfico do Perfil (Etapa 4)
│   ├── ConfirmDialog.tsx       diálogo de confirmação (até 3 opções)
│   ├── AlbumCover.tsx          capa da Cover Art Archive + inicial de reserva (Etapa 6)
│   ├── TrackList.tsx           seção "Faixas" do Detalhe (Etapa 6)
│   ├── ArtistAlbums.tsx        faixa "Mais de <artista>" (Etapa 6)
│   ├── LoadingState.tsx        indicador + texto "carregando" (Etapa 6)
│   ├── InlineError.tsx         erro com "Tentar de novo" dentro de uma seção (Etapa 6)
│   ├── Avatar.tsx              círculo com foto de perfil ou iniciais (Etapa 7)
│   ├── ProfilePhotoMenu.tsx    menu câmera/galeria/remover + falhas (Etapa 7)
│   └── ...                     botões, campos, chips, capa, cabeçalho
├── state/                   dados compartilhados entre telas (Context)
│   ├── AuthContext.tsx         sessão (login/cadastro no backend)
│   ├── ReviewsContext.tsx      avaliações (backend) + rascunhos (aparelho)
│   ├── DiaryContext.tsx        escutas + "Quero ouvir" (Etapa 4)
│   ├── AlbumsContext.tsx       álbuns já abertos, salvos no aparelho (Etapa 6)
│   └── ProfilePhotoContext.tsx foto de perfil, estado global (Etapa 7)
├── services/
│   ├── endpoints.ts            endereços dos serviços + regra "só https fora do dev" (Etapa 8)
│   ├── api.ts                  única função que faz HTTP para o backend (Etapa 5)
│   ├── musicbrainz.ts          MusicBrainz + Cover Art Archive (Etapa 6)
│   ├── photoPicker.ts          câmera e galeria do aparelho (Etapa 7)
│   └── useRequest.ts           estados de uma consulta: carregando/sucesso/vazio/erro
├── storage/                 acesso ao armazenamento do aparelho (Etapa 4)
│   ├── storage.ts              chaves + loadJSON / saveJSON (dados comuns, AsyncStorage)
│   ├── usePersistentState.ts   useState que grava no aparelho
│   ├── secureStorage.ts        credenciais no SecureStore (Keychain/Keystore) — Etapa 8
│   └── useSecureSession.ts     sessão (token) no SecureStore + migração da antiga — Etapa 8
├── validation/
│   └── forms.ts                regras dos formulários (login, cadastro, avaliação) — Etapa 8
├── data/
│   └── seed.ts                 dados de exemplo da primeira abertura (MBIDs reais)
├── feedback/
│   └── FeedbackContext.tsx     avisos ("Avaliação publicada")
├── theme/colors.ts          cores, espaçamentos, tamanhos de toque, fontes
├── types/index.ts           tipos: Album, Track, Disc, Review, Draft, Listen, WantItem, rotas
├── utils/
│   ├── date.ts                 formatação de datas ("21 out") e durações ("4:05")
│   └── albumHistory.ts         linha do tempo e resumo do Detalhe do álbum (Etapa 8)
└── **/__tests__/            testes do app, perto do código testado (Etapa 8)
docs/                        documentação de cada etapa
```

Regra de separação: a **tela** decide o que mostrar e para onde ir, o
**componente** decide como desenhar, o **state** guarda os dados, o
**storage** grava e lê do aparelho, o **service** conversa com o servidor,
com o MusicBrainz e com os recursos do aparelho (câmera/galeria),
o **tema** guarda os valores visuais, e as **regras** (validação, montagem
da linha do tempo) ficam em funções puras fora das telas, em `validation/`
e `utils/` (Etapa 8).

## Ordem dos Providers (App.tsx)

```text
SafeAreaProvider
└── AuthProvider              sessão (os outros precisam saber quem está logado)
    └── ProfilePhotoProvider  foto de perfil (Etapa 7)
        └── AlbumsProvider    álbuns já abertos (Etapa 6)
            └── ReviewsProvider   avaliações e rascunhos
                └── DiaryProvider escutas e "Quero ouvir"
                    └── FeedbackProvider
                        └── RootNavigator
```

## Caminho de um dado

Exemplo: tocar em "Ouvi hoje" no Detalhe do álbum.

```text
AlbumDetailScreen   onPress → addListen(albumId)
DiaryContext        setListens(prev => [novaEscuta, ...prev])
usePersistentState  o valor mudou → saveJSON('sleeve:escutas', lista)
storage.ts          AsyncStorage.setItem(...)
                    ↓ (o estado mudou, então todas as telas que leem redesenham)
AlbumDetailScreen   linha do tempo ganha "Ouviu de novo"
ProfileScreen       contador de escutas e gráfico atualizados
```

Exemplo com o backend: tocar em "Publicar" na Nova avaliação (Etapa 5).

```text
NewReviewScreen     handleSave → await addReview(album, verdict, texto)
ReviewsContext      api('/reviews', { method: 'POST', token, body: { album, verdict, text } })
api.ts              confere https (fora do dev) → fetch → http://<ip-do-pc>:3333/reviews
server/src/         middleware/auth.js (hash do token, validade) → routes/reviews.js
                    → validation.js → push em data.reviews → store.save()
                    ← 201 + avaliação criada (id, data, autor)
ReviewsContext      setReviews(prev => [criada, ...prev]) → cache no aparelho
NewReviewScreen     fecha e mostra "Avaliação publicada"
                    (se o servidor recusar: aviso vermelho e a tela fica aberta)
```

Exemplo com o serviço externo: buscar e abrir um álbum (Etapa 6).

```text
SearchScreen        texto digitado → 600 ms sem digitar → term
useRequest          loading → searchAlbums(term, filtro)
musicbrainz.ts      fila (1,1 s) → GET musicbrainz.org/ws/2/release-group?query=...
                    ← JSON → toAlbum → Album[]
useRequest          success (ou empty / error)
SearchScreen        lista; toque → navigate('AlbumDetail', { albumId, album })
AlbumDetailScreen   getAlbumDetails → rememberAlbum (sleeve:albuns)
                    → getTracks(releaseId) → TrackList
                    → getArtistAlbums(artistId) → ArtistAlbums
AlbumCover          <Image uri="coverartarchive.org/release-group/<id>/front-250">
```

Exemplo com o recurso nativo: escolher a foto de perfil (Etapa 7).

```text
ProfileScreen         toque no avatar → ProfilePhotoMenu
ProfilePhotoMenu      "Escolher da galeria" → choosePhoto('library')
photoPicker.ts        launchImageLibraryAsync → recorte → copia para Documentos
                      ← { status: 'ok', uri }  (ou canceled / denied / unavailable / error)
ProfilePhotoContext   setPhotos({ [userId]: uri }) → grava 'sleeve:fotos-perfil'
                      ↓ Perfil, Configurações, Feed e Nova avaliação redesenham
ProfilePhotoMenu      aviso "Foto de perfil atualizada"
```

E ao abrir o app:

```text
useSecureSession    lê a sessão do SecureStore (e migra a antiga do AsyncStorage, Etapa 8)
usePersistentState  loadJSON('sleeve:escutas', seed) → setValue + ready = true
RootNavigator       espera auth, reviews e diary ficarem ready
                    → mostra Login (sem sessão) ou as abas (com sessão)
```

## Onde mexer para…

| Quero… | Arquivo |
|---|---|
| Criar um dado novo salvo no aparelho | chave em `storage.ts` → tipo em `types/index.ts` → `usePersistentState` num context → função de criar/remover no context |
| Mudar os dados de exemplo | `data/seed.ts` (só valem numa instalação nova, ou depois de limpar os dados do app/Expo Go) |
| Mudar quantos eventos a linha do tempo mostra | `TIMELINE_PREVIEW` em `AlbumDetailScreen.tsx` |
| Mudar quantos meses o gráfico mostra | `MONTHS_SHOWN` em `ProfileSummary.tsx` |
| Mudar o tempo de gravação do rascunho | `DRAFT_DELAY_MS` em `NewReviewScreen.tsx` |
| Ver o que está gravado | web: ferramentas do navegador → Application → Local Storage |
| Zerar os dados no celular | Configurações → "Apagar meus dados", ou desinstalar o app/limpar dados do Expo Go |
| Nova rota no backend | arquivo em `server/src/routes/` (registrado em `server/src/app.js`) → regra em `validation.js` → função no context que chama `api(...)` → teste em `server/__tests__/` |
| Mudar a porta/endereço do servidor | `PORT` no `server/.env` (e `DEV_API_PORT` em `src/services/endpoints.ts`), ou `EXPO_PUBLIC_API_URL` no `.env` do app |
| Mudar a validade do token / o limite de login | `TOKEN_TTL_DAYS`, `LOGIN_MAX_ATTEMPTS`, `LOGIN_BLOCK_MINUTES` no `server/.env` |
| Ligar o HTTPS do servidor | `TLS_CERT_FILE` e `TLS_KEY_FILE` no `server/.env` (ver `docs/etapa-08.md`) |
| Mudar uma regra de formulário | `src/validation/forms.ts` (e a mesma regra em `server/src/validation.js`) |
| Rodar testes / lint | `npm test`, `npm run test:coverage`, `npm run lint`, `npm run typecheck`, `npm run check` |
| Zerar o banco do servidor | `npm --prefix server run reset` (apaga `server/data.json` e recria com os exemplos) |
| Nova tela | tipo em `RootStackParamList` → arquivo em `screens/` → `Stack.Screen` no `RootNavigator` |
| Nova consulta ao MusicBrainz | função em `services/musicbrainz.ts` usando `mbGet` → `useRequest(() => minhaFuncao(...), [deps])` na tela |
| Mudar o que a busca exclui (ao vivo, coletâneas…) | `ONLY_OFFICIAL` em `musicbrainz.ts` |
| Mudar o tempo de espera da busca | `SEARCH_DELAY_MS` em `SearchScreen.tsx` |
| Mudar quantas faixas aparecem antes de "Mostrar todas" | `PREVIEW` em `TrackList.tsx` |
| Tempo-limite / novas tentativas do MusicBrainz | `TIMEOUT_MS`, `MAX_RETRIES`, `RETRY_DELAY_MS` em `musicbrainz.ts` |
| Mudar a compressão/recorte da foto de perfil | `PICKER_OPTIONS` em `services/photoPicker.ts` |
| Mudar o texto do pedido de permissão da câmera | plugin `expo-image-picker` no `app.json` |
| Mudar as mensagens de falha da câmera/galeria | `choose()` em `components/ProfilePhotoMenu.tsx` |
| Tamanho da capa baixada | `coverUrl` (250 ou 500) e a regra `size > 100` em `AlbumCover.tsx` |
