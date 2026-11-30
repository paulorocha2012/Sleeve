# Arquitetura — Sleeve

> Documento vivo: começa simples na Etapa 1 e é detalhado a cada etapa em
> que a arquitetura evolui (ver seção "Evolução por etapa"). Não é uma
> entrega obrigatória da Etapa 1, mas é mantido desde já para acompanhar o
> desenvolvimento.

## Visão geral

```
┌────────────────────────┐
│   App (React Native)    │
│  Expo + TypeScript       │
└───────────┬──────────────┘
            │
   ┌────────┼─────────────┐
   ▼                          ▼  HTTP + JSON
┌─────────────┐      ┌──────────────────┐
│ MusicBrainz   │      │ Backend próprio     │
│ + CoverArt     │      │ Node + Express      │
│ (dados de     │      │ (contas,            │
│ álbum/EP,     │      │  avaliações)        │
│ capas) — Et.6 │      │ server/data.json    │
└─────────────┘      └──────────────────┘
            ▲
            │
   ┌────────┴─────────┐
   │ AsyncStorage        │
   │ (sessão, cache,    │
   │  fila offline)       │
   └────────────────────┘
```

## Camadas (src/)

- `screens/` — telas da aplicação (uma por arquivo), sem lógica de acesso a
  dados diretamente — apenas UI e chamadas para `state/`/`data/` (e, a
  partir de uma etapa futura, `services/`).
- `navigation/` — configuração de navegação: stack raiz com fluxo de
  autenticação (grupo sem sessão / com sessão) + tabs principais (Etapa 3).
- `components/` — componentes de UI reutilizados por mais de uma tela
  (botão, botão de ícone, cabeçalho, chips, campo de texto, diálogo de
  confirmação, estado vazio, capa de álbum, badge de veredito, alternador
  gostei/não gostei, campo de busca, item de lista, casca de tela).
- `feedback/` — canal global de feedback visual (avisos/"toast"), Etapa 3.
- `theme/` — tokens de cor/espaçamento/raio/tipografia/alvo de toque
  usados por todas as telas (contraste e tamanhos revisados na Etapa 3).
- `state/` — estado compartilhado entre telas: `AuthContext` (sessão),
  `ReviewsContext` (avaliações e rascunhos), `DiaryContext` (escutas e
  "Quero ouvir"), `AlbumsContext` (álbuns já abertos, Etapa 6) e
  `ProfilePhotoContext` (foto de perfil, Etapa 7). Desde a Etapa 4 todos
  salvam no aparelho.
- `storage/` — acesso ao AsyncStorage (`storage.ts`) e o hook
  `usePersistentState`, usado pelos contexts no lugar de `useState`
  (Etapa 4).
- `utils/` — funções auxiliares (formatação de datas).
- `data/` — dados de exemplo da primeira abertura (`seed.ts`). O catálogo
  mock saiu na Etapa 6.
- `services/` — comunicação por rede: backend próprio (`api.ts`, Etapa 5),
  MusicBrainz + Cover Art Archive (`musicbrainz.ts`, Etapa 6) e o hook
  `useRequest`, que dá os estados de cada consulta. Também os recursos do
  aparelho: câmera e galeria (`photoPicker.ts`, Etapa 7).
- `types/` — tipos TypeScript do domínio (`Album`, `Review`, tipos de
  navegação).

## Modelo de dados (backend, Etapa 5)

Guardado em `server/data.json` (lido inteiro ao iniciar o servidor e
reescrito a cada alteração). O que fica só no aparelho está em
[`etapa-04.md`](etapa-04.md#3-estrutura-dos-dados-armazenados) e
[`etapa-05.md`](etapa-05.md).

**users**
- id (texto/uuid)
- name
- email (único, minúsculo)
- password ("sal:hash" com scrypt — nunca a senha em texto)

**sessions** — objeto `token → id do usuário`

**reviews**
- id (uuid)
- albumId (MBID do release-group no MusicBrainz, desde a Etapa 6)
- album (resumo enviado pelo app: id, title, artist, year, type — Etapa 6)
- userId (dono — só ele edita/apaga)
- author (nome exibido)
- verdict ("gostei" | "nao_gostei")
- text (1 a 500 caracteres)
- createdAt, updatedAt

Nenhuma tabela de "notas" existe por design — o campo `verdict` é
estritamente binário.

## Decisões técnicas e justificativas

| Decisão | Justificativa |
|---|---|
| React Native + Expo | Ciclo rápido de teste no dispositivo físico; grande suporte a recursos nativos via Expo SDK. |
| TypeScript | Reduz erros de integração ao consumir APIs externas (MusicBrainz, Supabase). |
| ~~Supabase como backend~~ → backend próprio em Node + Express (Etapa 5) | Ver nota da Etapa 5 abaixo e `docs/etapa-05.md`, seção 6: roda no próprio PC com `npm run server`, sem conta externa, e todo o código das regras (senha, dono da avaliação, validação) fica no repositório para ser explicado. |
| MusicBrainz + Cover Art Archive | APIs públicas, gratuitas, sem necessidade de chave — evita bloqueios/custos durante o semestre. |
| Sem sistema de notas | Requisito central do projeto: avaliação deve ser só "gostei/não gostei" + crítica em texto. |
| AsyncStorage para dados locais | Simples, nativo do ecossistema Expo, suficiente para sessão/cache/fila offline (sem necessidade de SQL local nesta fase). |

## Evolução por etapa (roadmap)

| Etapa | Foco | Conceitos da disciplina cobertos |
|---|---|---|
| 1 | Proposta e planejamento (sem código-fonte) | Análise de requisitos, arquitetura inicial |
| 2 | Protótipo de interface: telas reais e navegáveis, componentes reutilizáveis, sem persistência nem backend | Interfaces, navegação, componentização, responsividade |
| 3 | Navegação completa (fluxo de autenticação, cadastro, configurações), UX (Lei de Fitts, feedback visual) e acessibilidade (leitores de tela, contraste) | Navegação, usabilidade, acessibilidade |
| 4 | Persistência local (avaliações e sessão salvas no dispositivo, dados de álbum ainda mockados) | Persistência local, gerenciamento de estado |
| 5 | **Primeira versão com backend** (Node + Express): contas com senha conferida no servidor e CRUD de avaliações compartilhado entre usuários | Arquitetura cliente-servidor, integração frontend/backend, tratamento de erros |
| 6 | **Integração com serviço externo**: MusicBrainz (busca, detalhe, faixas, discografia) + Cover Art Archive (capas), com estados de carregamento/sucesso/erro/vazio | Comunicação com APIs externas, protocolo HTTP, tratamento de estados de rede |
| 7 | **Estado global e recurso nativo**: foto de perfil pela câmera ou galeria, compartilhada entre Perfil, Configurações, Feed e Nova avaliação (`ProfilePhotoContext`) | Gerenciamento de estado global, recursos nativos do dispositivo, permissões |
| 8 | **Segurança, testes e qualidade de código**: nada sensível no código (`.env`), https fora do dev, token no SecureStore e com hash/validade no servidor, limite de login, servidor dividido em módulos, 161 testes automatizados (~95% de cobertura), ESLint + TypeScript | Segurança, testes automatizados, análise estática, organização do código |
| 9 | A definir pelo enunciado da etapa (testes já entraram na Etapa 8) | — |
| 10 | Otimização de listas/imagens e build de publicação (EAS) | Desempenho, preparação para publicação |
| final | Revisão geral, documentação final e polimento | Todos os anteriores |

> **Nota (Etapa 2):** as linhas 1 e 2 foram ajustadas em relação à versão
> original deste roadmap (escrita antes da divulgação do enunciado
> oficial de cada etapa, com base apenas nas regras gerais da disciplina).
> A Etapa 1 real cobriu só proposta/planejamento, e a implementação da
> interface (antes prevista para dentro da Etapa 1) passou a ser o foco
> desta Etapa 2, empurrando persistência local para a Etapa 3. As demais
> linhas foram renumeradas/compactadas para manter o roadmap dentro de 10
> etapas + final.

> **Nota (Etapa 3):** o enunciado oficial da Etapa 3 pediu navegação, UX
> e acessibilidade — não persistência local. A linha 3 passou a refletir
> isso, persistência local foi para a Etapa 4, e as antigas etapas 5
> (autenticação) e 6 (sincronização/feed social) foram unidas na Etapa 6,
> já que ambas dependem do Supabase. O restante do roadmap segue igual e
> continuará sendo ajustado conforme os enunciados de cada etapa forem
> divulgados.

> **Nota (Etapa 4):** além da persistência pedida no enunciado, a etapa
> incluiu escutas, lista "Quero ouvir", edição/remoção de avaliações e
> rascunho, em resposta à avaliação oral da Etapa 3 (pouca interação
> além de avaliar). Todos são dados persistidos, ou seja, continuam dentro
> do tema da etapa. Detalhes em `docs/etapa-04.md`.

> **Nota (Etapa 5):** o enunciado da Etapa 5 pediu a primeira versão
> com backend "à escolha do aluno". Em vez do Supabase previsto, foi feito
> um backend próprio em Node + Express com os dados num arquivo JSON:
> não depende de conta/serviço externo, roda com um comando e deixa as
> regras de negócio no código do repositório. Com isso, autenticação e
> feed entre usuários (antes Etapa 6) entraram agora, e a integração com a
> MusicBrainz passou para a Etapa 6. Detalhes em `docs/etapa-05.md`.

Mudanças de escopo, se necessárias, serão registradas nesta tabela e
justificadas conforme exigido pelas regras da disciplina.

> **Nota (Etapa 6):** o enunciado pediu integração com um serviço externo
> por HTTP, com estados de carregamento, sucesso, erro e ausência de dados.
> Foi feita a integração prevista desde a Etapa 1 (MusicBrainz + Cover Art
> Archive), substituindo o catálogo mock. Além da busca e das capas, o
> Detalhe ganhou lista de faixas e "Mais de <artista>" — também dados do
> serviço, em resposta ao comentário da avaliação oral sobre pouca coisa
> visual. A avaliação enviada ao backend passou a levar um resumo do álbum.
> Detalhes em `docs/etapa-06.md`.

> **Nota (Etapa 7):** o enunciado pediu um estado global e pelo menos um
> recurso nativo. Dos recursos previstos (compartilhar, notificações, foto
> de perfil), foi feita só a foto de perfil, com câmera e galeria, porque
> ela é ao mesmo tempo o recurso nativo e um estado usado por quatro telas.
> A foto fica só no aparelho (não vai ao backend). Detalhes em
> `docs/etapa-07.md`.
