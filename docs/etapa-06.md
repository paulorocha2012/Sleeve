# Etapa 6 — Integração com API ou serviço externo

Até a Etapa 5 o catálogo de álbuns era fixo (`mockAlbums.ts`, 6 álbuns
inventados) e a capa era só a primeira letra do título. Nesta etapa o
Sleeve passou a buscar os álbuns de verdade em um **serviço externo**:

- **MusicBrainz** — enciclopédia aberta de música. Dá os dados de cada
  álbum/EP: título, artista, ano, tipo, edições e lista de faixas.
- **Cover Art Archive** — acervo de capas ligado ao MusicBrainz. Dá a
  imagem da capa a partir do mesmo id do álbum.

O mock foi removido: a busca, o detalhe do álbum e as capas vêm desses
serviços. O backend próprio da Etapa 5 continua cuidando de contas e
avaliações.

```text
                           HTTPS + JSON (só GET)
              ┌──────────────────────────────────────┐
              │                                      ▼
┌───────────────────────┐              ┌──────────────────────────┐
│ App (Expo Go)          │              │ musicbrainz.org/ws/2      │
│ telas                  │              │ (dados dos álbuns)        │
│  └ services/           │              └──────────────────────────┘
│     ├ musicbrainz.ts ──┤              ┌──────────────────────────┐
│     │  (coverUrl) ─────┼─── imagem ──▶│ coverartarchive.org       │
│     └ api.ts ──────────┤              │ (capas)                   │
└───────────────────────┘              └──────────────────────────┘
              │  HTTP + JSON (Etapa 5)
              ▼
┌───────────────────────┐
│ server/ (Node+Express) │  contas + avaliações (agora com o resumo do álbum)
└───────────────────────┘
```

## 1. Serviço utilizado

| | MusicBrainz | Cover Art Archive |
|---|---|---|
| O que é | Base de dados aberta de música (metadados) | Acervo de capas dos lançamentos do MusicBrainz |
| Base URL | `https://musicbrainz.org/ws/2` | `https://coverartarchive.org` |
| Protocolo | HTTPS, respostas em JSON (`fmt=json`) | HTTPS, responde redirecionando para o arquivo da imagem |
| Autenticação | Nenhuma — API pública | Nenhuma |
| Limite | 1 requisição por segundo por cliente; acima disso responde **503** | Sem limite relevante para o app |
| Exigência | Mandar um `User-Agent` que identifique o app | — |
| Documentação | https://musicbrainz.org/doc/MusicBrainz_API | https://musicbrainz.org/doc/Cover_Art_Archive/API |

**Por que esse serviço:** já estava previsto desde a Etapa 1
(`docs/proposta.md` e `docs/arquitetura.md`), é gratuito, não pede conta
nem chave (nada sensível para esconder do repositório) e é especializado
exatamente no que o Sleeve precisa: álbuns e EPs, separados por tipo.

**Vocabulário do MusicBrainz usado no código:**

| Termo | O que é no Sleeve |
|---|---|
| **release-group** | O "álbum" em si (ex.: *In Rainbows*). O `id` dele (um **MBID**, ex.: `6e335887-60ba-38f0-95af-fae7774336bf`) passou a ser o `albumId` do app. |
| **release** | Uma edição do álbum (CD de 2007, vinil japonês, relançamento...). Cada uma tem a sua lista de faixas. |
| **medium** | Um disco dentro da edição (CD 1, CD 2, lado de fita...). |
| **artist-credit** | Lista de artistas creditados com o texto que os une (ex.: Milton Nascimento **&** Lô Borges). |

## 2. Endpoints utilizados

Todas as operações com o serviço externo são **consultas** (método
**GET**). O envio e a atualização de dados continuam no backend próprio
(seção 4), agora levando os dados que vieram do MusicBrainz.

| # | Operação no app | Método | Endpoint | Onde |
|---|---|---|---|---|
| 1 | Buscar álbuns/EPs | GET | `/ws/2/release-group?query=...&limit=25&fmt=json` | `searchAlbums` → aba Buscar |
| 2 | Dados de um álbum + edições | GET | `/ws/2/release-group/{mbid}?inc=artist-credits+releases+media&fmt=json` | `getAlbumDetails` → Detalhe |
| 3 | Faixas de uma edição | GET | `/ws/2/release/{releaseId}?inc=recordings&fmt=json` | `getTracks` → Detalhe, seção "Faixas" |
| 4 | Outros álbuns do artista | GET | `/ws/2/release-group?query=arid:{artistId} AND ...&limit=50&fmt=json` | `getArtistAlbums` → Detalhe, "Mais de ..." |
| 5 | Capa do álbum | GET | `https://coverartarchive.org/release-group/{mbid}/front-250` (ou `front-500`) | `coverUrl` → componente `AlbumCover` |

Todo o código dessas chamadas está em **`src/services/musicbrainz.ts`**.

### 2.1 Busca (endpoint 1)

A busca usa a sintaxe de pesquisa do MusicBrainz (Lucene). O texto que a
pessoa digita entra assim (exemplo para "in rainbows", filtro "Todos"):

```text
(releasegroup:"in rainbows"^4 OR artist:"in rainbows"^2
   OR releasegroup:(in rainbows) OR artist:(in rainbows))
AND (primarytype:album OR primarytype:ep)
AND status:official AND NOT secondarytype:live AND NOT secondarytype:compilation
```

- `releasegroup:"..."^4` — título **igual** ao digitado vale 4× mais;
  `artist:"..."^2` — nome do artista igual vale 2×; as outras duas partes
  aceitam títulos/artistas que só **contêm** as palavras.
- `primarytype` — o filtro de chips da tela: Todos (álbum ou EP), só
  `album` ou só `ep`. Singles ficam de fora.
- `status:official` e `NOT secondarytype:live/compilation` — tira
  bootlegs, discos ao vivo e coletâneas, que poluíam o resultado (buscar
  "radiohead" sem isso traz centenas de shows gravados).
- Caracteres especiais da sintaxe (`" ( ) : * ?` ...) digitados pela
  pessoa viram espaço (`cleanText`), para não quebrar a consulta.

### 2.2 Escolha da edição para a lista de faixas (endpoints 2 e 3)

Um álbum tem várias edições. O endpoint 2 traz todas, com o formato dos
discos (`inc=media`), e a função `pickRelease` escolhe uma:

1. só edições **oficiais**, da mais antiga para a mais nova;
2. a primeira cujos discos sejam todos **CD** ou **Digital Media**;
3. se não houver, a oficial mais antiga; se nem isso, a primeira da lista.

O motivo do passo 2: em vinil e fita as faixas são numeradas por lado
(A1, A2, B1...) e às vezes a ordem muda. Com CD/digital a lista sai como
as pessoas conhecem.

### 2.3 Capa (endpoint 5)

A Cover Art Archive não devolve JSON nesse endereço: responde com um
**redirecionamento (307)** para o arquivo `.jpg` hospedado no Internet
Archive, ou **404** se ninguém cadastrou capa para o álbum. Por isso o app
não faz `fetch` da capa — passa o endereço direto para o `<Image>` do
React Native, que segue o redirecionamento sozinho. `front-250` é usado em
listas e `front-500` nas capas grandes (mais de 100 px).

## 3. Estrutura dos dados recebidos

Respostas reais, cortadas para mostrar só os campos que o app usa
(o MusicBrainz manda muitos outros, que são ignorados).

### Busca — `GET /release-group?query=...`

```json
{
  "count": 68372,
  "release-groups": [
    {
      "id": "6e335887-60ba-38f0-95af-fae7774336bf",
      "title": "In Rainbows",
      "primary-type": "Album",
      "secondary-types": [],
      "first-release-date": "2007-10-10",
      "artist-credit": [
        { "name": "Radiohead", "joinphrase": "",
          "artist": { "id": "a74b1b7f-71a5-4011-9441-d0b5e4122711", "name": "Radiohead" } }
      ]
    }
  ]
}
```

### Detalhe — `GET /release-group/{mbid}?inc=artist-credits+releases+media`

```json
{
  "id": "b29e94e7-0b0b-3a66-ab06-e02f8fa5054f",
  "title": "Clube da Esquina",
  "primary-type": "Album",
  "first-release-date": "1972",
  "artist-credit": [
    { "name": "Milton Nascimento", "joinphrase": " & ",
      "artist": { "id": "1bfa27e3-0376-4206-a772-4586e25a64f5", "name": "Milton Nascimento" } },
    { "name": "Lô Borges", "joinphrase": "",
      "artist": { "id": "5bddb0fa-66f7-47c8-bf00-afecab627d59", "name": "Lô Borges" } }
  ],
  "releases": [
    { "id": "53c31a17-289a-4544-a3f9-5c53e06f3e05", "status": "Official", "date": "1972",
      "media": [ { "format": "12\" Vinyl" }, { "format": "12\" Vinyl" } ] },
    { "id": "8a34fe7a-af00-42df-bf3c-e3a869b69062", "status": "Official", "date": "1989",
      "media": [ { "format": "CD" }, { "format": "CD" } ] }
  ]
}
```

Aqui `pickRelease` pula o vinil de 1972 e fica com o CD de 1989.

### Faixas — `GET /release/{releaseId}?inc=recordings`

```json
{
  "id": "8a34fe7a-af00-42df-bf3c-e3a869b69062",
  "media": [
    {
      "position": 1,
      "format": "CD",
      "tracks": [
        { "id": "…", "number": "1", "title": "Tudo que você podia ser", "length": 177026 },
        { "id": "…", "number": "2", "title": "Cais", "length": 165333 }
      ]
    },
    { "position": 2, "format": "CD", "tracks": [ "…" ] }
  ]
}
```

`length` vem em milissegundos e pode ser `null` (faixa sem duração
cadastrada — o app mostra "–").

### Erros

| Situação | Resposta do serviço | O que o app faz |
|---|---|---|
| Passou de 1 req/s ou servidor cheio | `503 {"error": "...busy..."}` | Espera 2 s e tenta de novo; depois 4 s; na 3ª falha mostra "O MusicBrainz está ocupado agora..." |
| id inválido (ex.: dado antigo `a1`) | `400` | "Esse álbum não foi encontrado no MusicBrainz." |
| id válido que não existe | `404` | Mesma mensagem |
| Sem internet / não respondeu em 10 s | (sem resposta) | "Sem conexão com o MusicBrainz. Confira a internet e tente de novo." |
| Álbum sem capa (Cover Art Archive) | `404` | Fica a inicial do título no lugar da imagem |

### Como vira dado do app

`toAlbum` converte cada release-group no tipo `Album`
(`src/types/index.ts`), o mesmo usado pelas telas desde a Etapa 2:

| Campo do MusicBrainz | Campo no app | Conversão |
|---|---|---|
| `id` | `id` | igual (MBID) |
| `title` | `title` | igual |
| `artist-credit[]` | `artist` | junta `name + joinphrase` → "Milton Nascimento & Lô Borges" |
| `first-release-date` | `year` | 4 primeiros caracteres → número; vazio vira `null` |
| `primary-type` | `type` | `"EP"` → `'EP'`, o resto → `'Álbum'` |

As faixas viram `Disc[]` (`position`, `format`, `tracks[]`) e cada faixa
vira `Track` (`id`, `number`, `title`, `length`).

## 4. Dados enviados

### Para o MusicBrainz

Só parâmetros na URL (GET não tem corpo) e dois cabeçalhos:

```http
GET /ws/2/release-group/6e335887-60ba-38f0-95af-fae7774336bf?inc=artist-credits%20releases%20media&fmt=json
Accept: application/json
User-Agent: Sleeve/0.6 ( https://github.com/paulorocha2012/Sleeve )
```

O `User-Agent` é pedido pelo MusicBrainz para saber quem está usando a
API. No navegador (`npm run web`) ele não é enviado, porque o navegador
não deixa trocar esse cabeçalho.

### Para o backend próprio (envio e atualização)

Os dados do álbum que vieram do MusicBrainz agora vão junto na avaliação.
O **envio** (`POST /reviews`) mudou de `{ albumId, verdict, text }` para:

```json
{
  "album": {
    "id": "6e335887-60ba-38f0-95af-fae7774336bf",
    "title": "In Rainbows",
    "artist": "Radiohead",
    "year": 2007,
    "type": "Álbum"
  },
  "verdict": "gostei",
  "text": "Atmosférico e coerente, ótimo pra ouvir em sequência."
}
```

O servidor confere o resumo (`cleanAlbum` em `server/index.js`: id no
formato de MBID, título e artista de 1 a 300 caracteres, ano inteiro ou
`null`, tipo `Álbum`/`EP`), guarda em `review.album` e devolve a avaliação
criada (201). Resumo inválido → `400 { "error": "Álbum inválido." }`.

A **atualização** (`PUT /reviews/:id`) e a remoção continuam como na
Etapa 5 — o álbum de uma avaliação não muda.

**Por que guardar o resumo:** o Feed mostra avaliações de outras pessoas,
de álbuns que este aparelho talvez nunca abriu. Sem o resumo, cada cartão
do Feed teria de consultar o MusicBrainz — com o limite de 1 requisição por
segundo, um feed de 20 cartões levaria 20 segundos para aparecer.

## 5. Fluxo de comunicação

### Buscar

```text
SearchScreen        pessoa digita "in rainbows"
                    ↓ espera 600 ms sem digitar (debounce)
useRequest          estado = loading → "Buscando no MusicBrainz…"
musicbrainz.ts      searchAlbums → mbGet → espera a vez na fila (1,1 s entre chamadas)
                    → fetch GET /release-group?query=...
                    ← 200 JSON → toAlbum em cada item
useRequest          lista vazia? estado = empty : estado = success
SearchScreen        mostra a lista (ou "Nada encontrado")
AlbumCover          cada capa: <Image uri="coverartarchive.org/…/front-250">
```

Se a pessoa continuar digitando antes da resposta, a resposta antiga é
descartada (`useRequest` marca a consulta anterior como inativa).

### Abrir um álbum

```text
Busca/Feed/Perfil   navigate('AlbumDetail', { albumId, album })
AlbumDetailScreen   cabeçalho aparece na hora com o `album` recebido
  1. getAlbumDetails(albumId)        → título/artista atualizados, edição escolhida
     AlbumsContext.rememberAlbum     → grava em `sleeve:albuns` (Perfil e Nova avaliação usam)
  2. getTracks(releaseId)            → seção "Faixas"
  3. getArtistAlbums(artistId, id)   → seção "Mais de Radiohead"
```

As três consultas saem uma depois da outra (a fila garante 1,1 s entre
elas), e cada seção tem o seu próprio estado: as faixas podem estar
carregando enquanto o resto da tela já está pronto.

### Publicar uma avaliação

```text
NewReviewScreen     album = getAlbum(albumId)  (gravado pelo Detalhe)
ReviewsContext      api('/reviews', { method: 'POST', body: { album, verdict, text } })
server/index.js     cleanAlbum → reviewError → grava → 201
FeedScreen          cartão usa review.album (sem chamar o MusicBrainz)
```

## 6. Tratamento dos estados

O hook **`useRequest`** (`src/services/useRequest.ts`) é usado por todas
as consultas ao MusicBrainz. Ele devolve exatamente um destes estados:

| Estado | Quando | Busca | Detalhe — Faixas | Detalhe — Mais do artista |
|---|---|---|---|---|
| `idle` | Ainda não há o que consultar | "Busque um álbum ou EP — digite pelo menos 2 letras" | — | — |
| `loading` | Esperando a resposta | Indicador + "Buscando no MusicBrainz…" | Indicador + "Carregando faixas…" | "Buscando mais de Radiohead…" |
| `success` | Chegou com dados | Lista + "6 resultados no MusicBrainz" | Lista (6 primeiras + "Mostrar todas"), total de faixas e minutos, "Disco 1/2" se houver mais de um | Faixa horizontal de capas |
| `empty` | Chegou, mas vazio | "Nada encontrado" + "Limpar busca e filtros" | "O MusicBrainz ainda não tem a lista de faixas deste álbum." | "Nenhum outro álbum ou EP de ... no MusicBrainz." |
| `error` | Falhou | Ícone de Wi-Fi cortado, mensagem e **Tentar de novo** | Caixa vermelha com a mensagem e **Tentar de novo** | Mesma caixa |

Casos especiais do Detalhe:

- Aberto **sem** dados do álbum (não veio pelos parâmetros nem estava
  salvo): a tela inteira mostra "Carregando álbum no MusicBrainz…" e, se
  falhar, um estado de erro com "Tentar de novo".
- Aberto **com** dados (caso normal): o cabeçalho, os botões e as
  avaliações aparecem na hora; só as seções do MusicBrainz esperam.
- Se a consulta 1 falhar, a seção Faixas mostra o erro e o "Tentar de
  novo" repete a consulta 1.

Capas: enquanto a imagem carrega, sem internet ou sem capa cadastrada,
aparece a inicial do título (que fica por baixo da imagem desde o início).

Acessibilidade: os textos de carregamento e de erro são regiões "vivas"
(`accessibilityLiveRegion`), então o leitor de tela anuncia "Buscando no
MusicBrainz…" e a mensagem de erro sem a pessoa precisar procurar. Cada
faixa é lida como "Faixa 3: Nude, 4:15".

## 7. Instruções para executar e testar

Nada precisa ser configurado para o serviço externo: sem conta, sem chave,
sem `.env`. Só é preciso que o **celular tenha internet** (além de estar na
mesma Wi-Fi do PC, por causa do backend da Etapa 5).

```bash
npm install
npm run server:install

npm --prefix server run reset   # IMPORTANTE: recria data.json com os álbuns reais
npm run server                  # terminal 1
npm start                       # terminal 2
```

O `reset` é necessário uma vez: o `data.json` da Etapa 5 tem avaliações
sem o resumo do álbum (o servidor avisa no terminal se encontrar isso). No
celular, se o app já tinha dados da Etapa 4/5, use Configurações →
"Apagar meus dados" (ou limpe os dados do Expo Go) para trocar as escutas
de exemplo antigas pelas novas.

### Roteiro de teste

Entre com **paulo@sleeve.app / (senha do `DEMO_PASSWORD`)**.

1. **Feed com dados do serviço** — os cartões mostram capas reais (Cover
   Art Archive). Clube da Esquina, In Rainbows e dont smile at me.
2. **Busca — estado vazio inicial** — aba Buscar sem digitar nada:
   "Busque um álbum ou EP".
3. **Busca — carregando e sucesso** — digite `in rainbows`: aparece
   "Buscando no MusicBrainz…" e depois a lista com "N resultados no
   MusicBrainz". Troque o chip para **EP**: nova consulta, só EPs.
4. **Busca — ausência de dados** — digite `xqzwvk`: "Nada encontrado" e o
   botão "Limpar busca e filtros".
5. **Detalhe** — toque em *In Rainbows* (Radiohead). Veja "Carregando
   faixas…", depois as 10 faixas com duração e, no fim da tela, "Mais de
   Radiohead". Toque numa capa dessa faixa horizontal: abre outro álbum
   (o botão Voltar retorna ao anterior).
6. **Mais de um disco** — abra *Clube da Esquina* pelo Feed e toque em
   "Mostrar todas": as faixas aparecem separadas em "Disco 1 · CD" e
   "Disco 2 · CD".
7. **Envio de dados com o resumo** — num álbum que você ainda não avaliou
   (ex.: busque `acabou chorare`), toque em **Avaliar este álbum**,
   escolha o veredito, escreva e **Publicar**. No terminal do servidor
   aparece `POST /reviews`; em `server/data.json` a avaliação nova tem o
   campo `album` com título, artista, ano e tipo. Entre com
   marina@sleeve.app em outro aparelho (ou saia e entre) e veja o cartão
   no Feed com a capa.
8. **Atualização** — edite a avaliação recém-criada (`PUT /reviews/:id`,
   como na Etapa 5).
9. **Erro** — ligue o modo avião e faça uma busca: "Não foi possível
   buscar — Sem conexão com o MusicBrainz..." e "Tentar de novo". Desligue
   o modo avião e toque em "Tentar de novo": a lista aparece. Abrir um
   álbum em modo avião mostra o cabeçalho (dados salvos) e a caixa de erro
   na seção Faixas.
10. **Limite de requisições** — buscas muito seguidas podem receber 503
    do MusicBrainz; o app tenta de novo sozinho (até 2 vezes) antes de
    mostrar "O MusicBrainz está ocupado agora".

Também dá para conferir as chamadas direto no navegador, por exemplo:
`https://musicbrainz.org/ws/2/release-group/6e335887-60ba-38f0-95af-fae7774336bf?inc=artist-credits+releases+media&fmt=json`

## 8. Configuração e informações sensíveis

- O MusicBrainz e a Cover Art Archive **não usam credenciais**: não existe
  chave, token ou senha do serviço externo no app nem no repositório.
- O único dado de "configuração" é o `User-Agent` (`USER_AGENT` em
  `musicbrainz.ts`), que é público por natureza — só identifica o app.
- Endereços (`MB_URL`, `CAA_URL`), tempo-limite (`TIMEOUT_MS`), intervalo
  entre chamadas (`MIN_INTERVAL_MS`) e novas tentativas (`MAX_RETRIES`,
  `RETRY_DELAY_MS`) são constantes no topo de `musicbrainz.ts`.
- O token de sessão do backend próprio continua só na memória/AsyncStorage
  do aparelho, nunca no código. `server/data.json` (senhas com hash) não
  vai para o Git (`.gitignore`).

## 9. Arquivos novos e alterados

| Arquivo | O que mudou |
|---|---|
| `src/services/musicbrainz.ts` | **Novo.** Toda a comunicação com MusicBrainz e Cover Art Archive. |
| `src/services/useRequest.ts` | **Novo.** Hook com os estados idle/loading/success/empty/error. |
| `src/state/AlbumsContext.tsx` | **Novo.** Álbuns já abertos, salvos em `sleeve:albuns`. |
| `src/components/TrackList.tsx` | **Novo.** Seção de faixas do Detalhe. |
| `src/components/ArtistAlbums.tsx` | **Novo.** Faixa horizontal "Mais de ...". |
| `src/components/LoadingState.tsx`, `InlineError.tsx` | **Novos.** Peças visuais dos estados de carregamento e erro. |
| `src/components/AlbumCover.tsx` | Mostra a capa real; a inicial virou o fundo/reserva. |
| `src/screens/SearchScreen.tsx` | Busca no MusicBrainz com debounce e os estados. |
| `src/screens/AlbumDetailScreen.tsx` | Três consultas, seções Faixas e "Mais de ...". |
| `src/screens/FeedScreen.tsx`, `ProfileScreen.tsx`, `NewReviewScreen.tsx` | Leem o álbum de `review.album` / `AlbumsContext` em vez do mock. |
| `src/state/ReviewsContext.tsx` | `addReview(album, ...)` envia o resumo do álbum. |
| `src/types/index.ts` | `Album` sem `cover`, `year` pode ser `null`; tipos `Track`, `Disc`; `Review.album`. |
| `src/data/seed.ts` | Dados de exemplo com MBIDs reais. |
| `src/data/mockAlbums.ts` | **Removido.** |
| `server/index.js` | `POST /reviews` recebe e valida `album`. |
| `server/db.js` | Avaliações de exemplo com álbuns reais; aviso para `data.json` antigo. |

## 10. Limitações

- **1 requisição por segundo:** o Detalhe faz 3 consultas, então a seção
  "Mais de ..." aparece cerca de 2–3 s depois da tela abrir.
- **Busca depende do MusicBrainz:** a qualidade e a ordem dos resultados
  são as do serviço. Álbuns pouco conhecidos podem estar sem ano, sem capa
  ou sem faixas — cada caso tem o seu estado na tela.
- **Sem cache das consultas:** abrir o mesmo álbum de novo consulta o
  serviço de novo (só o resumo do álbum fica salvo). Cache e desempenho
  ficam para a etapa de otimização.
- **Resumo do álbum congelado:** se o MusicBrainz corrigir o título de um
  álbum depois, as avaliações antigas continuam com o título da época.

## 11. Outras mudanças desta etapa

- Expo atualizado do SDK 57 para o 58 (React 19.3, React Native 0.88),
  porque o Expo Go do iPhone passou a abrir só projetos do SDK 58 e no iOS
  não dá para instalar uma versão antiga dele. Os plugins `expo-font` e
  `expo-status-bar` foram registrados no `app.json` pelo próprio
  `npx expo install --fix`.
- No React Native 0.88 o tipo da referência de um campo de texto passou a
  ser `TextInputInstance` (antes se usava o próprio `TextInput`). Mudou em
  `TextField`, `SearchField`, Login, Criar conta e Buscar — só o tipo, o
  comportamento (`ref.current?.focus()`) é o mesmo.
- `ListHeaderComponent`/`ListFooterComponent` da `FlatList` não aceitam
  mais `null` na tipagem; Feed e Detalhe passam `undefined` quando não há
  nada para mostrar.
