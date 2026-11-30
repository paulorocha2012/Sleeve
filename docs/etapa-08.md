# Etapa 8 — Segurança, testes e qualidade de código

Nesta etapa o Sleeve não ganhou telas novas. O trabalho foi deixar o que já
existia **mais confiável**: tirar do código tudo que é sensível, garantir
que senha e token viajem e fiquem guardados com proteção, cobrir o projeto
com **testes automatizados** e ligar ferramentas que encontram erro no
código antes de ele rodar.

Resumo do que o enunciado pede e onde está:

| Pede | Resposta curta | Onde ver no código |
|---|---|---|
| 1. Informação sensível sem hardcode | Tudo que é configuração ou segredo vem de `server/.env` (fora do Git); a senha das contas de demonstração saiu do código | `server/src/config.js`, `server/.env.example`, `.gitignore` |
| 2. Comunicação por https | MusicBrainz e Cover Art Archive sempre em https; o app **recusa** backend em http fora do modo dev; o servidor sobe em https com certificado | `src/services/endpoints.ts`, `src/services/api.ts`, `server/index.js` |
| 3. Tokens e credenciais | No celular: sessão no **SecureStore** (Keychain/Keystore). No servidor: só o **hash** do token, com **validade**; senha com scrypt; limite de tentativas de login | `src/storage/secureStorage.ts`, `src/storage/useSecureSession.ts`, `server/src/security/` |
| 4. Testes automatizados (70%) | **161 testes**, todos passando; cobertura de **94,85%** das instruções (mínimo de 70% configurado no Jest) | `**/__tests__/`, `jest.config.js` |
| 5. Organização por funcionalidade | Servidor dividido em pastas por função (`security/`, `middleware/`, `routes/`); regras saíram das telas | `server/src/`, `src/validation/`, `src/utils/albumHistory.ts` |
| 6. Análise estática / lint | **ESLint** (regras oficiais do Expo + regras do projeto) e **TypeScript** (`tsc --noEmit`), sem erros | `eslint.config.js`, `tsconfig.json` |
| 7. Separação de responsabilidades | Montar o servidor (`app.js`) separado de ligar (`index.js`); validação, segurança e rotas em módulos próprios | `server/src/app.js` |

## 0. O que já existia e foi refeito nesta etapa

O professor pediu que tudo que já tocava nos itens da Etapa 8 fosse
**refeito** dentro dela. Estas partes vinham das Etapas 5 e 6 e foram
reescritas em arquivos novos (o diff da tag `etapa-08` mostra o código
saindo do lugar antigo e entrando no novo):

| Já existia (onde) | Como ficou na Etapa 8 |
|---|---|
| Senha com scrypt, em `server/db.js` | Reescrita em `server/src/security/password.js`, agora também à prova de valor salvo malformado. O `db.js` foi apagado. |
| Validações no meio das rotas (`isEmail`, `reviewError`, `cleanAlbum` em `server/index.js`) | Reescritas em `server/src/validation.js`, com limites novos (nome até 80, senha até 128 caracteres, ano do álbum plausível). |
| Middleware de token e checagem de dono (401/403) em `server/index.js` | Refeitos em `server/src/middleware/auth.js` e `routes/reviews.js`, já com o token novo (hash + validade). |
| Token guardado **em texto** no `data.json` | Agora só o hash SHA-256, com validade. Sessões antigas são apagadas ao abrir o servidor. |
| Sessão (com token) no **AsyncStorage** do celular | Movida para o **SecureStore**; a sessão antiga é migrada e apagada do AsyncStorage. |
| Senha das contas de demonstração (`123456`) escrita em `server/db.js`, no `README` e nos docs das Etapas 5–7 | Saiu do código e dos docs: vem de `DEMO_PASSWORD` no `server/.env`. |
| `.env` e `server/data.json` no `.gitignore` | `.gitignore` refeito e comentado (inclui `server/.env`, certificados `*.pem/*.key`, `coverage/`). |
| URLs https do MusicBrainz/Cover Art dentro de `musicbrainz.ts` e o `EXPO_PUBLIC_API_URL` em `api.ts` | Centralizados em `src/services/endpoints.ts`, junto com a regra "só https fora do dev". |
| Script `"test": "jest"` no `package.json`, mas **sem o Jest instalado** | Refeito com Jest de verdade, `test:coverage`, `lint`, `typecheck` e `check`. |

## 1. Informações sensíveis e como são protegidas

### Quais são

| Informação | Onde existe | Proteção |
|---|---|---|
| **Senha** das contas | Digitada no app → vai ao servidor no login/cadastro | Nunca é guardada no celular. No servidor vira `sal:hash` (scrypt, sal aleatório por conta). Nunca volta em nenhuma resposta. Comparação em tempo constante. |
| **Token de sessão** | Resposta do login → celular → cabeçalho `Authorization` | Celular: SecureStore (criptografado pelo sistema). Servidor: só o hash SHA-256, com validade de 30 dias. Logout apaga a sessão no servidor. |
| **Senha das contas de demonstração** | Antes: no código (`server/db.js`) | Agora: `DEMO_PASSWORD` no `server/.env`, fora do Git. |
| **Configuração do servidor** (porta, validade do token, limite de login, CORS, certificado) | Antes: constantes no `index.js` | Agora: variáveis de ambiente lidas por `server/src/config.js`. |
| **Banco** `server/data.json` (e-mails, hashes de senha e de token) | No PC que roda o servidor | Fora do Git; gravado com permissão só do dono do arquivo (`0o600`) e de forma atômica (arquivo temporário + renomear). |
| **Certificado e chave do HTTPS** | No PC que roda o servidor | Fora do Git (`*.pem`, `*.key`, `*.crt`, `*.p12` no `.gitignore`); caminho informado pelo `.env`. |

O app **não tem nenhuma chave de API**: MusicBrainz e Cover Art Archive são
públicos. O único valor configurável do app é `EXPO_PUBLIC_API_URL` — e
como toda variável `EXPO_PUBLIC_*` vai dentro do app instalado, o
`.env.example` avisa para nunca colocar segredo nela.

### Como funciona o `.env`

```text
server/.env.example   ← vai para o Git: só os NOMES das variáveis e explicações
server/.env           ← NÃO vai para o Git: os VALORES de verdade, só no seu PC
```

Ao ligar, `server/index.js` carrega o `.env` (pacote `dotenv`) e
`server/src/config.js` confere cada variável: número inválido ou
certificado sem chave **impedem o servidor de subir**, com uma mensagem
clara, em vez de rodar com configuração errada.

Sem `DEMO_PASSWORD`, as contas de demonstração são criadas com uma senha
aleatória que ninguém conhece: o feed continua com conteúdo, mas ninguém
entra nelas. Assim não existe "senha padrão" que funcione em qualquer
instalação.

> **Histórico do Git.** A senha antiga de demonstração (`123456`) continua
> nos commits das etapas anteriores — apagar do histórico exigiria
> reescrever tags já entregues. Ela deixou de valer: o banco novo usa a
> senha do `.env` (por isso o `npm --prefix server run reset` nas
> instruções). Nenhuma credencial real nunca esteve no repositório.

### Outras proteções do servidor

- **Mensagens que não entregam informação**: login com e-mail inexistente
  e com senha errada recebem a mesma resposta; token ausente, inválido ou
  vencido também. Erros inesperados viram "Erro interno no servidor." — o
  detalhe (caminho de arquivo, pilha) fica só no terminal.
- **Cabeçalhos de segurança** em toda resposta: `X-Content-Type-Options:
  nosniff`, `X-Frame-Options: DENY`, `Cache-Control: no-store`; e o
  `X-Powered-By: Express` foi desligado.
- **Corpo limitado a 10 KB** (413 acima disso) e senha limitada a 128
  caracteres — ninguém consegue travar o servidor mandando um texto enorme
  para o scrypt.
- **Log sem dados**: o terminal mostra só método e caminho, nunca corpo
  nem cabeçalhos (onde estão senha e token).

## 2. Comunicação segura

A regra, em `src/services/endpoints.ts`: **fora do modo de desenvolvimento,
só https**. Em http, qualquer pessoa na mesma rede (um Wi-Fi público, por
exemplo) consegue ler o tráfego — inclusive a senha no login e o token.

| Conexão | Como fica |
|---|---|
| App → MusicBrainz (`https://musicbrainz.org/ws/2`) | Sempre https |
| App → Cover Art Archive (`https://coverartarchive.org`) | Sempre https |
| App → backend, **em desenvolvimento** (Expo Go) | http na rede local, no PC do desenvolvedor — o app descobre o IP sozinho |
| App → backend, **build de produção** | Endereço vem de `EXPO_PUBLIC_API_URL` e **precisa** ser https. Se não for, `api()` recusa antes de montar a requisição: nenhum dado sai do aparelho. |

Como isso aparece no código:

```ts
// src/services/api.ts
export async function api<T>(path: string, ...) {
  const insecure = insecureUrlError(API_URL, __DEV__);
  if (insecure) throw new ApiError(insecure, 0);   // antes de qualquer fetch
  ...
}
```

`__DEV__` é uma variável do React Native: `true` no Expo Go / modo dev,
`false` no app publicado. Os sistemas também ajudam: num build de produção
o iOS (App Transport Security) e o Android 9+ já bloqueiam http por padrão.

**HTTPS no servidor.** Com `TLS_CERT_FILE` e `TLS_KEY_FILE` no `.env`, o
`server/index.js` sobe com `https.createServer` em vez de
`http.createServer` (testado: `curl -k https://localhost:3443/health` →
`{"ok":true}`; em http na mesma porta a conexão é recusada). Para gerar um
certificado de desenvolvimento confiável no seu PC, o jeito mais simples é
o `mkcert`:

```powershell
mkcert -install
mkcert -key-file server/certs/key.pem -cert-file server/certs/cert.pem 192.168.0.10 localhost
```

e no `server/.env`: `TLS_CERT_FILE=certs/cert.pem` e
`TLS_KEY_FILE=certs/key.pem` (os caminhos são relativos à pasta onde o
servidor é iniciado). Para o celular confiar, o certificado raiz do mkcert
precisa ser instalado nele também — por isso, no dia a dia com o Expo Go,
o servidor continua em http na rede local, e o https fica para quando o
backend for publicado (Etapa 10).

## 3. Tokens e credenciais

### O caminho do token

```text
1. Login        app ──(e-mail + senha)──▶ servidor
                servidor confere a senha (scrypt) e cria um token aleatório de 32 bytes
2. Servidor     guarda  sessions[ sha256(token) ] = { userId, expiresAt: hoje + 30 dias }
                devolve { user, token }  ← única vez em que o token existe em texto no servidor
3. Celular      guarda { user, token } no SecureStore (chave "sleeve.sessao")
4. Cada pedido  Authorization: Bearer <token>
                servidor calcula sha256(token), procura a sessão, confere a validade
5. Saída        app apaga do SecureStore e avisa o servidor, que apaga a sessão
```

### No celular: SecureStore

`src/storage/secureStorage.ts` usa o `expo-secure-store`:

- **iOS**: Keychain, criptografado pelo sistema.
- **Android**: valor criptografado com uma chave do Android Keystore.
- Opção `WHEN_UNLOCKED_THIS_DEVICE_ONLY`: só pode ser lido com o aparelho
  desbloqueado e não vai para backup nem para outro aparelho.

Antes (Etapas 5–7) a sessão ficava no AsyncStorage, que é um arquivo comum
sem criptografia. `src/storage/useSecureSession.ts` faz a **migração**: ao
abrir o app, se não houver sessão no SecureStore mas houver no lugar antigo,
ela é copiada para o SecureStore e apagada do AsyncStorage. Quem já estava
logado continua logado, e o token sai do arquivo desprotegido. Sessão
antiga sem token (formato da Etapa 4) é simplesmente descartada.

O resto dos dados do app (escutas, rascunhos, cache do feed, foto) continua
no AsyncStorage: não dá acesso a conta nenhuma.

Se o sistema não conseguir ler o SecureStore (ex.: a chave de criptografia
foi perdida), o app trata como "sem sessão" e pede login — nunca trava.

### No servidor

`server/src/security/tokens.js`:

- **Hash do token** (`sha256`): quem copiar o `data.json` vê só hashes e
  não consegue usá-los como token.
- **Validade** (`TOKEN_TTL_DAYS`, padrão 30): token vencido recebe 401 e o
  app volta para o login (o `ReviewsContext` chama `signOut` em qualquer
  401).
- **Formato conferido**: o cabeçalho só é aceito como `Bearer` + 64
  caracteres hexadecimais.
- **Limpeza**: ao abrir, o servidor apaga sessões vencidas e as do formato
  antigo (token em texto). Quem estava logado com um token antigo precisa
  entrar de novo — de propósito.

`server/src/security/loginLimiter.js` — **limite de tentativas**: depois de
`LOGIN_MAX_ATTEMPTS` (5) senhas erradas seguidas para o mesmo e-mail, o
login desse e-mail fica bloqueado por `LOGIN_BLOCK_MINUTES` (15) — o
servidor responde **429** com o cabeçalho `Retry-After`, mesmo que a senha
esteja certa. Entrar com sucesso zera a contagem. No app, o aviso "Muitas
tentativas. Tente de novo em 15 min." aparece como os outros avisos.

## 4. Testes automatizados

### Ferramentas

| Ferramenta | Para quê |
|---|---|
| **Jest** 30 | Roda os testes e mede a cobertura. Dois "projetos" na mesma execução: `app` e `server` (`jest.config.js`). |
| **jest-expo** | Prepara o ambiente do React Native/Expo para rodar no Node. |
| **React Native Testing Library** | Renderiza componentes e telas e simula o que a pessoa faz (tocar, digitar), procurando os elementos como o leitor de tela encontra: pelo papel (`button`, `radio`, `header`) e pelo rótulo. |
| **supertest** | Faz requisições HTTP de verdade no app Express, sem abrir porta. |

Nenhum teste precisa de internet, de servidor ligado ou de celular:

- **Rede falsa** (`src/__tests__/support/fakeNetwork.ts`): troca o `fetch`
  por uma função que responde como o backend e como o MusicBrainz
  responderiam. Dá para simular servidor fora do ar, MusicBrainz fora do
  ar, busca vazia e token vencido.
- **Banco em memória** nos testes do servidor (`createStore({ file: null })`).
- **Recursos do aparelho** simulados em `jest.setup.js`: SecureStore (um
  `Map`), AsyncStorage (versão de teste do próprio pacote), câmera/galeria e
  sistema de arquivos.

### Os três tipos de teste

1. **Unitários** — uma função isolada: entra valor, sai resultado.
   Ex.: `validateSignUp`, `hashPassword/checkPassword`, `insecureUrlError`,
   `buildHistory`.
2. **De componentes** — um componente renderizado sozinho: ex. o
   `PrimaryButton` desabilitado não responde ao toque e avisa o leitor de
   tela; o `ConfirmDialog` chama `onConfirm`/`onCancel`.
3. **De telas (fluxos)** — o `<App />` inteiro, com navegação e todos os
   Providers, percorrendo o caminho da pessoa: entrar → buscar → abrir o
   álbum → avaliar → editar → apagar. Esses testes cobrem as telas e
   mostram que as partes funcionam juntas.

### Arquivos de teste e o que cada um verifica

**Servidor** (`server/__tests__/`, 50 testes):

| Arquivo | Testes | O que verifica | Módulos testados |
|---|---|---|---|
| `auth.routes.test.js` | 14 | Cadastro (dados inválidos, e-mail repetido, senha salva como hash, token salvo como hash, resposta sem senha); login (senha do `.env`, mesma mensagem para e-mail/senha errados, **bloqueio após várias tentativas** e por e-mail); logout invalida o token; contas demo sem `DEMO_PASSWORD` | `routes/auth.js`, `security/*`, `validation.js`, `store.js`, `seed.js` |
| `reviews.routes.test.js` | 18 | Feed ordenado e público; criar exige token válido; álbum limpo; validação; não avaliar duas vezes; **403 para quem não é dono**; 404; apagar "as minhas"; **token vencido = 401**; cabeçalhos de segurança; CORS; JSON malformado (400); corpo grande (413); rota inexistente (404) | `routes/reviews.js`, `middleware/*`, `app.js` |
| `security.test.js` | 18 | scrypt com sal aleatório e valor malformado; token: hash, validade, formato `Bearer`, limpeza de sessões antigas; limite de login com relógio falso; `config.js` (padrões, leitura, recusa de valores inválidos); `store.js` com arquivo de verdade numa pasta temporária; validação de álbum/cadastro; erro 500 sem detalhes internos | `security/*`, `config.js`, `store.js`, `validation.js`, `middleware/http.js` |

**App** (111 testes):

| Arquivo | Testes | Tipo | O que verifica | Módulos testados |
|---|---|---|---|---|
| `src/__tests__/auth.flow.test.tsx` | 14 | Telas | Erros dos campos sem chamar o servidor; senha errada no campo; servidor fora do ar; **sessão no SecureStore e token ausente do AsyncStorage**; token no `Authorization`; abrir já logado; **migração da sessão antiga**; sessão da Etapa 4 descartada; **token vencido desloga**; cadastro (validação, e-mail repetido, sucesso, erro de rede, voltar) | `LoginScreen`, `SignUpScreen`, `SettingsScreen`, `AuthContext`, `useSecureSession`, `RootNavigator` |
| `src/__tests__/reviews.flow.test.tsx` | 9 | Telas | Detalhe com dados, faixas e avaliações; escuta, Quero ouvir, "Mostrar tudo", remover escuta; abrir outro disco do artista; MusicBrainz fora do ar + "Tentar de novo"; publicar (com o corpo exato enviado ao servidor); erro ao publicar mantém o texto; rascunho guardado/recuperado/descartado; editar (diálogo de saída) e apagar | `AlbumDetailScreen`, `NewReviewScreen`, `FeedScreen`, `ReviewsContext`, `DiaryContext`, `AlbumsContext` |
| `src/__tests__/search.flow.test.tsx` | 5 | Telas | Mínimo de 2 letras; filtro enviado ao MusicBrainz em https; sem resultado + limpar filtros; erro + "Tentar de novo"; × limpa o texto | `SearchScreen`, `useRequest`, `musicbrainz.ts` |
| `src/__tests__/profile.flow.test.tsx` | 10 | Telas | Perfil filtrando a grade; foto pela galeria em todo lugar; câmera negada ("Pedir de novo" e "Abrir Ajustes"); sem câmera; erro na galeria; Configurações: dados da conta, apagar dados, cancelar saída, foto por lá | `ProfileScreen`, `SettingsScreen`, `ProfilePhotoMenu`, `ProfilePhotoContext` |
| `src/validation/__tests__/forms.test.ts` | 18 | Unitário | E-mail, login, cadastro (incluindo limite de senha), mensagens singular/plural, estado do formulário de avaliação (nova e edição) | `validation/forms.ts` |
| `src/services/__tests__/endpoints.test.ts` | 8 | Unitário | Serviços em https; **http recusado em produção** e aceito em dev; endereço do backend em cada situação | `services/endpoints.ts` |
| `src/services/__tests__/api.test.ts` | 8 | Unitário | JSON e `Authorization`; 204; erro do servidor vira `ApiError`; erro sem JSON; falha de rede; **endereço http bloqueado fora do dev sem chamar o `fetch`** | `services/api.ts` |
| `src/services/__tests__/musicbrainz.test.ts` | 9 | Unitário | Busca em https e limpeza da sintaxe; escolha da edição em CD; artista desconhecido; faixas por disco; discografia ordenada; **503 com novas tentativas**; mensagens de erro; URL da capa | `services/musicbrainz.ts` |
| `src/services/__tests__/photoPicker.test.ts` | 7 | Unitário | Câmera com permissão e cópia para Documentos; negada; galeria cancelada; navegador (base64, limite de tamanho) | `services/photoPicker.ts` |
| `src/storage/__tests__/storage.test.ts` | 7 | Unitário | AsyncStorage (JSON corrompido, falha ao gravar); **SecureStore com `WHEN_UNLOCKED_THIS_DEVICE_ONLY`**, apagar, erro do Keychain, navegador | `storage/storage.ts`, `storage/secureStorage.ts` |
| `src/utils/__tests__/albumHistory.test.ts` | 7 | Unitário | Linha do tempo, resumo de escutas, contagem de vereditos, datas, corte de faixas | `utils/albumHistory.ts`, `utils/date.ts`, `TrackList.firstTracks` |
| `src/components/__tests__/components.test.tsx` | 9 | Componente | `PrimaryButton` (toque, desabilitado, carregando), `TextField` (erro, apoio, foco), `LikeToggle`, `ConfirmDialog`, `Avatar`, `InlineError` | `components/*` |

### Resultado da execução

```text
Test Suites: 15 passed, 15 total
Tests:       161 passed, 161 total
Time:        53.761 s

=============================== Coverage summary ===============================
Statements   : 94.85% ( 1328/1400 )
Branches     : 86.5% ( 846/978 )
Functions    : 90.56% ( 403/445 )
Lines        : 96.25% ( 1156/1201 )
================================================================================
```

Cobertura por pasta:

| Pasta | Instruções | Ramos | Funções | Linhas |
|---|---|---|---|---|
| `server/src` (todas as subpastas) | 100% | 95,5% | 100% | 100% |
| `src/screens` | 91,1% | 81,7% | 82,8% | 93,9% |
| `src/components` | 92,0% | 82,9% | 86,1% | 92,7% |
| `src/state` | 92,2% | 87,7% | 95,3% | 93,3% |
| `src/services` | 98,7% | 84,0% | 95,7% | 100% |
| `src/storage` | 93,2% | 93,3% | 89,5% | 98,5% |
| `src/navigation` | 94,4% | 75,0% | 83,3% | 94,4% |
| `src/feedback` | 95,2% | 76,2% | 91,7% | 97,1% |
| `src/validation`, `src/utils`, `src/data`, `App.tsx` | 100% | 100% | 100% | 100% |

"Ramos" são os caminhos de cada `if`/`?:`/`??` — é a medida mais exigente,
e mesmo ela fica acima de 70% em todas as pastas.

Saída completa (cada teste com o tempo, e a tabela de cobertura arquivo por
arquivo) em
[`mockups/etapa-08/resultado-testes.txt`](mockups/etapa-08/resultado-testes.txt).

**Sobre a cobertura**: ela é medida sobre o **projeto inteiro**, telas
incluídas (`collectCoverageFrom` em `jest.config.js`). Ficam fora só o que
não tem lógica para testar: `src/types/` (só tipos do TypeScript, nenhum
código roda), `src/theme/` (só cores e medidas) e `server/index.js` (só
liga a porta — tudo que ele usa está em `server/src/` e é testado). O
mínimo de **70%** está configurado em `coverageThreshold`: se a cobertura
cair abaixo disso, `npm run test:coverage` **falha**.

**Exemplo de teste** (de `reviews.flow.test.tsx`) — lê como o roteiro de
uma pessoa usando o app:

```tsx
it('publica uma avaliação nova (veredito + crítica)', async () => {
  const net = installFakeNetwork();
  await renderLoggedIn();
  await openInRainbows();                       // Buscar → "rainbows" → abrir o álbum
  await press('Avaliar este álbum');

  expect(button('Publicar')).toBeDisabled();    // ainda falta tudo
  await fireEvent.press(screen.getByRole('radio', { name: 'Gostei' }));
  await fireEvent.changeText(screen.getByLabelText('Sua crítica'), 'Melhor do Radiohead.');
  await press('Publicar');

  await expectFeedback('Avaliação publicada');
  expect(await screen.findByText('Paulo R. (você)')).toBeOnTheScreen();
  const sent = net.calls.find((c) => c.method === 'POST' && c.url.endsWith('/reviews'));
  expect(sent?.body).toEqual({ album: IN_RAINBOWS, verdict: 'gostei', text: 'Melhor do Radiohead.' });
});
```

Detalhe: os avisos ("Avaliação publicada") são conferidos pelo anúncio ao
leitor de tela (`expectFeedback`), porque o aviso some depois de ~3 s e,
num computador lento, poderia sumir antes da conferência — o anúncio fica
registrado.

## 5. Lint e análise estática

Duas ferramentas, rodando sobre o app **e** o servidor:

- **ESLint** (`eslint.config.js`) com o conjunto oficial do Expo
  (`eslint-config-expo`: regras de React, **React Hooks**, TypeScript e
  imports) e regras do projeto: `eqeqeq` (nada de `==`), `no-eval`,
  `no-implied-eval`, `prefer-const`, `no-var`, `no-console` (só
  `console.warn/error` no app) e variável sem uso proibida. O servidor tem
  as variáveis globais do Node; os testes, as do Jest.
- **TypeScript** em modo `strict` (`tsc --noEmit`): confere os tipos do
  app inteiro sem gerar arquivos.

**O que o lint encontrou na primeira execução** (9 erros e 1 aviso, todos
corrigidos nesta etapa):

| Problema | Arquivo | Correção |
|---|---|---|
| `setState` chamado direto dentro de `useEffect` (renderizações em cascata) | `services/useRequest.ts` | O resultado agora é guardado junto com a "chave" da consulta; o estado "carregando"/"parado" é calculado na renderização, sem `setState` no efeito. |
| Mesmo problema ao buscar o feed | `state/ReviewsContext.tsx` | A busca virou `requestFeed()`, que não mexe em estado; o efeito só aplica o resultado depois que a resposta chega. "Carregando" passou a ser calculado. |
| Ref (`useRef`) lida durante a renderização (5 ocorrências) | `feedback/FeedbackContext.tsx` | O valor da animação, que é lido no `style`, passou a vir de `useState`. |
| Variável reatribuída durante a renderização | `components/TrackList.tsx` | O corte das faixas virou a função pura `firstTracks`, fora do componente (e testada). |
| Import sem uso (`View`) | `components/ProfilePhotoMenu.tsx` | Removido. |
| Comentário `eslint-disable` desnecessário (aviso) | `server/src/middleware/http.js` | Removido. |

Hoje `npm run lint` e `npm run typecheck` terminam sem nenhuma mensagem
([`mockups/etapa-08/resultado-lint.txt`](mockups/etapa-08/resultado-lint.txt)).

## 6. Organização e separação de responsabilidades

### Servidor: de 2 arquivos para módulos por função

Antes, `server/index.js` (200 linhas) fazia tudo — configuração, CORS,
validação, autenticação, rotas, tratamento de erro — e `server/db.js`
misturava banco, senha e dados de exemplo. Agora:

```text
server/
├── index.js                 só lê o .env, abre o banco e liga (http ou https)
└── src/
    ├── app.js               monta o Express SEM ligar (é isso que os testes usam)
    ├── config.js            variáveis de ambiente, conferidas
    ├── store.js             banco JSON (ou só memória, nos testes)
    ├── seed.js              dados de exemplo
    ├── validation.js        regras dos dados que chegam
    ├── security/            password.js · tokens.js · loginLimiter.js
    ├── middleware/          auth.js (token) · http.js (cabeçalhos, CORS, log, erros)
    └── routes/              auth.js · reviews.js
```

A peça mais importante é a separação **montar × ligar**: `createApp({ store,
config })` recebe o banco e a configuração como parâmetros (em vez de ler
variáveis globais). Por isso o teste consegue criar um servidor novo, com
banco vazio na memória, a cada teste.

### App: regras fora das telas

| Antes | Depois |
|---|---|
| Validação do login, do cadastro e do formulário de avaliação escrita dentro de cada tela; o `isValidEmail` morava no `AuthContext` | `src/validation/forms.ts`: funções puras (`validateLogin`, `validateSignUp`, `reviewFormStatus`), com os mesmos limites do servidor. As telas só chamam e mostram. |
| A linha do tempo do álbum (escutas + avaliação + edição + Quero ouvir), o resumo e a contagem de vereditos montados dentro do `AlbumDetailScreen` (a maior tela, 505 linhas) | `src/utils/albumHistory.ts` (`buildHistory`, `listenSummary`, `verdictCounts`). |
| Endereços dos serviços espalhados (`musicbrainz.ts`, `api.ts`) | `src/services/endpoints.ts`, com a regra de https. |
| Sessão misturada com os outros dados do AsyncStorage | `src/storage/secureStorage.ts` + `useSecureSession.ts`. |

Os nomes continuam seguindo a funcionalidade (`AuthContext`,
`photoPicker`, `musicbrainz`, `loginLimiter`, `albumHistory`…), e cada
pasta tem um papel: **tela** decide o que mostrar, **componente** desenha,
**state** guarda, **storage** grava no aparelho, **service** fala com o
mundo de fora, **validation/utils** têm as regras puras. Os testes ficam em
`__tests__/` ao lado do que testam. Mapa completo em
[`estrutura.md`](estrutura.md).

## 7. Como executar os testes e as ferramentas de qualidade

```bash
npm install
npm run server:install    # o supertest dos testes do servidor fica em server/

npm test                  # todos os testes (app + servidor)
npm run test:coverage     # testes + cobertura (falha abaixo de 70%)
npm run lint              # ESLint
npm run lint:fix          # ESLint corrigindo o que for automático
npm run typecheck         # TypeScript
npm run check             # typecheck + lint + test:coverage, em sequência
```

Também dá para rodar uma parte só:

```bash
npx jest --selectProjects server          # só o servidor
npx jest src/services                     # só os testes de uma pasta
npx jest --coverage --verbose             # lista cada teste com o tempo
```

O relatório de cobertura em HTML (com as linhas não cobertas marcadas)
fica em `coverage/index.html` — abra no navegador. A pasta `coverage/` não
vai para o Git.

Os testes de telas esperam o MusicBrainz de mentira respeitar o limite de
1 requisição por segundo, então a execução completa leva cerca de 1 minuto.

### Para rodar o app depois desta etapa

1. `Copy-Item server/.env.example server/.env` e defina `DEMO_PASSWORD`.
2. `npm --prefix server run reset` — recria o banco com a senha do `.env`
   (o `data.json` antigo tinha a senha de demonstração anterior e tokens
   em texto).
3. `npm run server` e `npm start`, como antes. Quem já estava logado no
   Expo Go precisa entrar de novo (o token antigo não vale mais).

## 8. Limitações

- Em desenvolvimento, app e servidor conversam em http na rede local. O
  https do servidor funciona com certificado, mas o celular precisa confiar
  nele; o caminho definitivo é publicar o backend com https (Etapa 10).
- No navegador (`npm run web`, usado só nos vídeos de demonstração) não
  existe SecureStore; lá a sessão fica no armazenamento do navegador.
- Os bloqueios do limite de login ficam na memória do servidor: reiniciar o
  servidor zera a contagem.
- A senha de demonstração antiga continua no histórico do Git (ver seção 1),
  sem validade no banco novo.
