# Etapa 5 — Primeira versão funcional com backend

Até a Etapa 4 tudo vivia no celular: o login não conferia senha e cada
aparelho tinha as suas próprias avaliações. Nesta etapa o Sleeve ganhou um
**backend próprio** (pasta `server/`) e passou a ter divisão clara de
responsabilidades:

| Onde | O que faz |
|---|---|
| **App (frontend)** | Telas, navegação, validação rápida dos formulários, feedback visual, dados pessoais do aparelho (rascunhos, escutas, "Quero ouvir") e cache do feed |
| **Servidor (backend)** | Contas (cadastro e login com senha conferida), sessões (token) e avaliações de todos os usuários, com as regras de negócio: quem pode editar/apagar, uma avaliação por álbum por pessoa, veredito só gostei/não gostei, texto de 1 a 500 caracteres |

```text
Celular (Expo Go)                      PC (npm run server)
┌──────────────────────┐   HTTP+JSON   ┌───────────────────────┐
│ telas → contexts      │ ───────────▶ │ Express (index.js)     │
│        → services/api │ ◀─────────── │   → db.js → data.json  │
│ AsyncStorage (local)  │               └───────────────────────┘
└──────────────────────┘
```

## 1. Fluxo completo de negócio implementado

**Avaliar um álbum: criar → visualizar → alterar → excluir**, passando pelo
servidor em cada passo.

1. **Entrar** — o app manda e-mail e senha para `POST /auth/login`; o
   servidor confere a senha e devolve `{ user, token }`.
2. **Criar** — na Nova avaliação, "Publicar" manda `POST /reviews` com o
   token. O servidor valida, grava e devolve a avaliação com id e data.
3. **Visualizar** — a avaliação aparece no Detalhe do álbum, no Perfil e no
   Feed (`GET /reviews`, que traz as avaliações de **todos** os usuários).
4. **Alterar** — "Editar" → muda o veredito/texto → "Salvar" manda
   `PUT /reviews/:id`. O servidor só aceita se a avaliação for sua.
5. **Excluir** — "Apagar" → confirmação → `DELETE /reviews/:id`.

Capturas desse fluxo, tiradas rodando o app contra o servidor de verdade,
estão em `docs/mockups/etapa-05/` (01 a 07).

## 2. Passo a passo para executar o fluxo

Com o servidor e o app rodando (seção 7):

1. Na tela de Login, use a conta de demonstração **paulo@sleeve.app /
   (senha do `DEMO_PASSWORD`)** (ou toque em "Criar conta" e cadastre outra).
   - Teste antes uma senha errada: aparece "E-mail ou senha incorretos."
     embaixo do campo (`01-login-senha-errada.png`).
2. O Feed abre com as avaliações vindas do servidor (`02-feed-do-servidor.png`).
3. Aba **Buscar** → toque em **Litoral** (ainda sem avaliação sua).
4. **Avaliar este álbum** → note o "Publicar" desabilitado e a dica do que
   falta (`03-nova-avaliacao-incompleta.png`).
5. Escolha **Gostei**, escreva a crítica e toque em **Publicar** → aviso
   "Avaliação publicada"; sua avaliação aparece no Detalhe e na linha do
   tempo (`04-publicada-detalhe.png`). No terminal do servidor aparece
   `POST /reviews`.
6. No seu cartão, toque em **Editar**, troque para **Não gostei**, mude o
   texto e toque em **Salvar** → "Avaliação atualizada", cartão marcado
   como "editada" (`05-editada.png`). Servidor: `PUT /reviews/...`.
7. Toque em **Apagar** → confirme (`06-confirmar-apagar.png`) → "Avaliação
   apagada" e o álbum volta a "Ainda sem avaliações" (`07-apagada.png`).
   Servidor: `DELETE /reviews/...`.
8. (Social) Saia da conta, entre com **marina@sleeve.app / (senha do `DEMO_PASSWORD`)** e veja
   no Feed as avaliações do Paulo — sem botões de editar/apagar, porque não
   são dela.

## 3. Funcionalidades integradas nesta etapa

- **Login e cadastro reais**: a senha é conferida no servidor (guardada com
  hash scrypt, nunca em texto). A sessão (`{ user, token }`) continua salva
  no aparelho, como na Etapa 4: fechar e abrir o app mantém o login.
- **Avaliações no backend**: criar, editar e apagar usam a API; o Feed
  mostra as avaliações de todos os usuários.
- **"Apagar meus dados"** (Configurações) apaga suas avaliações no servidor
  (`DELETE /reviews/mine`) e os dados locais.
- **Sair** avisa o servidor para invalidar o token (`POST /auth/logout`).
- **Continua das etapas anteriores, sem mudança**: navegação (Etapa 3),
  acessibilidade e zonas do polegar (Etapa 3), rascunho, escutas, "Quero
  ouvir", linha do tempo e resumo do Perfil salvos no aparelho (Etapa 4).
- **Persistência local onde faz sentido**: a última lista do feed fica em
  cache (`sleeve:feed-cache`); sem conexão, o Feed ainda mostra o que já
  tinha carregado.

### Rotas do backend

| Método e rota | Precisa de login | O que faz |
|---|---|---|
| `GET /health` | não | Confere se o servidor está de pé |
| `POST /auth/signup` | não | Cria a conta e já devolve a sessão |
| `POST /auth/login` | não | Confere a senha e devolve a sessão |
| `POST /auth/logout` | sim | Invalida o token |
| `GET /reviews` | não | Lista todas as avaliações (mais recente primeiro) |
| `POST /reviews` | sim | Cria avaliação |
| `PUT /reviews/:id` | sim (dono) | Edita veredito e texto |
| `DELETE /reviews/:id` | sim (dono) | Apaga uma avaliação |
| `DELETE /reviews/mine` | sim | Apaga todas as avaliações do usuário |

"Precisa de login" = cabeçalho `Authorization: Bearer <token>`.

## 4. Tratamento de entradas inválidas

A validação acontece **nos dois lados**: o app valida para responder na
hora; o servidor valida de novo porque é ele quem garante as regras (alguém
poderia chamar a API sem passar pelo app).

| Situação | No app | No servidor (resposta) |
|---|---|---|
| Campo vazio / e-mail sem "@" / senha curta no cadastro | erro embaixo do campo, botão não envia | `400` com a mensagem |
| Senha errada | "E-mail ou senha incorretos." no campo de senha | `401` |
| E-mail já cadastrado | mensagem no campo de e-mail | `409` |
| Avaliação sem veredito ou sem texto | "Publicar" desabilitado + dica do que falta | `400` "Escolha gostei ou não gostei." / "Escreva sua crítica." |
| Texto acima de 500 caracteres | o campo para de aceitar no limite, contador fica vermelho | `400` |
| Veredito diferente de gostei/não gostei | impossível pela interface | `400` |
| Avaliar o mesmo álbum duas vezes | botão vira "Editar sua avaliação" | `409` "Você já avaliou este álbum." |
| Editar/apagar avaliação de outra pessoa | botões não aparecem | `403` |
| Avaliação que já não existe | aviso de erro | `404` |
| Token inválido ou expirado | o app sai da conta e volta ao Login | `401` |
| JSON malformado | — | `400` "Requisição inválida." |
| Servidor desligado / sem rede | aviso "Não foi possível falar com o servidor…" (espera no máximo 8 s) | — |

## 5. Mecanismos de feedback utilizados

- **Avisos (toast)** do `FeedbackContext`, já usado desde a Etapa 3 — agora
  também em **vermelho** para erros vindos do servidor ("Você já avaliou
  este álbum…", "Não foi possível falar com o servidor…").
- **Botões com estado de carregamento** enquanto espera o servidor:
  "Entrando…", "Publicando…", "Salvando…" (e o botão não aceita um
  segundo toque).
- **Erros no próprio campo** (senha errada, e-mail já cadastrado).
- **Faixa de erro no Feed** com "Tentar de novo" quando o servidor não
  responde (`08-servidor-desligado.png`), mantendo o feed em cache visível.
- **Puxar para atualizar** no Feed (indicador girando enquanto busca).
- **Diálogos de confirmação** antes de apagar (avaliação, dados) e sair.
- **Se a gravação falhar, nada se perde**: a tela de avaliação só fecha
  depois que o servidor confirma; se der erro, o texto continua lá (e no
  rascunho).

## 6. Principais decisões técnicas

- **Backend próprio em Node + Express em vez do Supabase planejado.** O
  enunciado deixa o backend à escolha. Um servidor próprio roda no PC com um
  comando, não depende de conta nem de chave externa e deixa todas as
  regras (senha, dono da avaliação, validação) em código que eu consigo
  mostrar e alterar na apresentação. O roadmap foi ajustado em
  `docs/arquitetura.md` (nota da Etapa 5).
- **Dados num arquivo JSON (`server/data.json`)** em vez de um banco SQL.
  Para poucos usuários e uma lista de avaliações é suficiente e fácil de
  abrir e conferir. O arquivo é criado na primeira execução com os dados de
  exemplo e fica fora do Git.
- **Token aleatório em vez de JWT.** O servidor sorteia um token no login e
  guarda `token → usuário`. É o jeito mais simples de entender "sessão";
  sair apaga o token.
- **Senha com `crypto.scrypt`** (biblioteca do próprio Node, sem
  dependência extra), guardada como `sal:hash`.
- **Uma única função de rede (`src/services/api.ts`)**: monta a URL, manda
  o token, tem tempo-limite de 8 s e transforma qualquer falha numa
  mensagem pronta para o usuário. As telas nunca chamam `fetch` direto.
- **Endereço do servidor descoberto sozinho**: o Expo Go já sabe o IP do PC
  onde o Expo está rodando (`Constants.expoConfig.hostUri`), então o app
  usa esse IP na porta 3333. Dá para trocar com `EXPO_PUBLIC_API_URL` no
  `.env`.
- **"Grava no servidor, depois atualiza a tela"** (sem atualização
  otimista): mais simples de explicar e a tela nunca mostra algo que o
  servidor recusou.
- **O que ficou só no aparelho**: rascunhos, escutas e "Quero ouvir" são
  dados pessoais do diário; continuam no AsyncStorage como na Etapa 4.
- **Identidade por id**: avaliações agora guardam `userId`, e "é minha?" é
  decidido pelo id da conta, não mais pelo nome.

## 7. Instruções para execução e teste

Pré-requisitos: Node.js 18+, Expo Go no celular, **celular e PC na mesma
rede Wi-Fi**.

```bash
# uma vez
npm install
npm run server:install        # instala o Express na pasta server/

# terminal 1 — backend
npm run server                # "Servidor do Sleeve rodando na porta 3333"

# terminal 2 — app
npm start                     # escaneie o QR code com o Expo Go
```

- Na primeira vez, o Windows pode perguntar se o Node pode usar a rede:
  marque **redes privadas** e permita, senão o celular não alcança o PC.
- O `--tunnel` do Expo não serve para o backend (o celular não acha o IP do
  PC). Nesse caso, crie um `.env` com
  `EXPO_PUBLIC_API_URL=http://<ip-do-pc>:3333` e reinicie o `npm start`.
- No navegador (`npm run web`) o app usa `localhost:3333` automaticamente.
- Para zerar o banco e voltar aos dados de exemplo:
  `npm --prefix server run reset`.

**Roteiro de teste** — o passo a passo da seção 2, mais:

1. **Servidor desligado:** pare o `npm run server` e puxe o Feed para baixo
   → faixa vermelha com "Tentar de novo"; o feed salvo continua visível.
   Tente publicar → aviso vermelho e a tela continua aberta com o texto.
   Ligue o servidor e toque em "Tentar de novo".
2. **Dados no servidor:** abra `server/data.json` depois de publicar/editar/
   apagar e veja a mudança; o terminal do servidor mostra cada requisição.
3. **Dois usuários:** cadastre uma conta nova no celular e publique; entre
   com outra conta (ou no navegador) e veja a avaliação no Feed sem os
   botões Editar/Apagar.
4. **Persistência da sessão:** feche o app de verdade e abra de novo → volta
   logado (a sessão continua no AsyncStorage).

**Verificações feitas nesta entrega:** `npx tsc --noEmit` sem erros;
`npx expo export --platform android` empacotando sem falhas; todas as rotas
testadas com `curl` (inclusive os erros 400/401/403/409); e o fluxo
completo da seção 2 executado automaticamente no navegador contra o
servidor (Playwright), gerando as capturas de `docs/mockups/etapa-05/`.

## 8. Limitações

- O servidor roda no PC: o celular precisa estar na mesma rede (ou usar
  `EXPO_PUBLIC_API_URL`). Publicar num servidor na internet fica para a
  etapa de build/publicação.
- `data.json` é lido e reescrito inteiro a cada alteração — ótimo para a
  disciplina, não para milhares de usuários.
- O token não expira sozinho (só ao sair). Sem HTTPS no ambiente local.
- Escutas e "Quero ouvir" ainda são por aparelho e ligadas ao nome do
  usuário.
- O catálogo de álbuns continua fixo no app (MusicBrainz na Etapa 6).
