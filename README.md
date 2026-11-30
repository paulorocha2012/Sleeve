# Sleeve

Um diário de álbuns e EPs. Sem notas, sem estrelas: apenas **gostei / não
gostei**, acompanhado da sua crítica.

Projeto desenvolvido de forma incremental para a disciplina Tecnologia de
Construção de Software II.

## Descrição da aplicação

Sleeve é um aplicativo mobile no espírito do Last.fm, Letterboxd e Rate Your
Music (RYM), mas focado exclusivamente em **álbuns e EPs** e com uma
diferença central: a avaliação nunca usa notas ou estrelas. Cada avaliação é
binária — **gostei** ou **não gostei** — sempre acompanhada de uma crítica
em texto escrita por quem avaliou.

## Tecnologias utilizadas

- **Mobile**: React Native (Expo) + TypeScript, React Navigation
  (native-stack + bottom-tabs).
- **Backend** (Etapa 5): servidor próprio em **Node.js + Express**
  (pasta `server/`), com os dados num arquivo JSON. Cuida das contas
  (senha conferida no servidor) e das avaliações de todos os usuários.
- **Serviço externo** (Etapa 6): API pública do **MusicBrainz** (busca,
  dados do álbum, faixas, discografia do artista) e **Cover Art Archive**
  (capas). Sem chave nem conta — nada sensível no repositório.
- **Persistência local**: AsyncStorage (Etapa 4) — sessão, rascunhos,
  escutas, lista "Quero ouvir" e cache do feed ficam salvos no aparelho.
- **Estado global**: Context API do React — sessão, avaliações, diário,
  álbuns, avisos e, desde a Etapa 7, a foto de perfil.
- **Recurso nativo** (Etapa 7): câmera e galeria (`expo-image-picker`) e
  arquivos do app (`expo-file-system`) para a foto de perfil.
- **Segurança e qualidade** (Etapa 8): configuração sensível em `.env`
  (fora do Git), token de sessão no **SecureStore** (Keychain/Keystore),
  token com hash e validade no servidor, limite de tentativas de login,
  https obrigatório fora do modo dev; **Jest** + Testing Library + supertest
  (testes automatizados, cobertura mínima de 70%), **ESLint** e
  **TypeScript** (`tsc`) como análise estática.

Detalhes e justificativas técnicas completas em
[`docs/proposta.md`](docs/proposta.md), [`docs/arquitetura.md`](docs/arquitetura.md)
e, para o que foi implementado em cada etapa, em
[`docs/etapa-02.md`](docs/etapa-02.md) (protótipo de interface),
[`docs/etapa-03.md`](docs/etapa-03.md) (navegação, UX e acessibilidade) e
[`docs/etapa-04.md`](docs/etapa-04.md) (persistência local),
[`docs/etapa-05.md`](docs/etapa-05.md) (primeira versão com backend),
[`docs/etapa-06.md`](docs/etapa-06.md) (integração com o MusicBrainz) e
[`docs/etapa-07.md`](docs/etapa-07.md) (estado global e foto de perfil) e
[`docs/etapa-08.md`](docs/etapa-08.md) (segurança, testes e qualidade). O mapa do
código (pastas, caminho dos dados, onde mexer) está em
[`docs/estrutura.md`](docs/estrutura.md).

## Instruções para execução

Pré-requisitos: Node.js 18+ e o app **Expo Go** no celular (Android/iOS), ou
um emulador Android / simulador iOS configurado. Celular e PC na **mesma
rede Wi-Fi** (o app conversa com o servidor que roda no PC) e celular com
**acesso à internet** (busca e capas vêm do MusicBrainz).

```bash
npm install
npm run server:install   # dependências do backend (pasta server/)
```

Configure o servidor (Etapa 8 — nada sensível fica no código): copie
`server/.env.example` para `server/.env` e defina pelo menos
`DEMO_PASSWORD` (a senha das contas de demonstração). No PowerShell:

```powershell
Copy-Item server/.env.example server/.env
notepad server/.env
npm --prefix server run reset   # recria o banco com a senha nova (apaga os dados locais)
```

Depois, em dois terminais:

```bash
npm run server           # terminal 1: backend na porta 3333
npm start                # terminal 2: app (Expo)
```

O app descobre sozinho o IP do PC pelo Expo. Se precisar de outro
endereço, crie um `.env` (modelo em `.env.example`) com
`EXPO_PUBLIC_API_URL=http://<ip-do-pc>:3333`. Em desenvolvimento http é
aceito; num build de produção o endereço precisa ser **https** (ver
[`docs/etapa-08.md`](docs/etapa-08.md#2-comunicação-segura)).
No Windows, permita o Node em **redes privadas** quando o firewall
perguntar.

O Metro abre um QR code no terminal/navegador — escaneie com o Expo Go para
rodar no celular, ou pressione `a`/`i` no terminal para abrir em um emulador
Android ou simulador iOS. Para rodar no navegador, instale uma vez o suporte
web (`npx expo install react-dom react-native-web @expo/metro-runtime`) e use
`npm run web`.

Contas de demonstração (criadas pelo servidor na primeira execução):
**paulo@sleeve.app** e **marina@sleeve.app**, com a senha que você definiu
em `DEMO_PASSWORD` no `server/.env`. Também dá para criar conta pelo app.
Para voltar o banco aos dados de exemplo: `npm --prefix server run reset`.

## Instruções para teste

### Testes automatizados e qualidade (Etapa 8)

```bash
npm install
npm run server:install   # o supertest (testes do servidor) fica em server/

npm test                 # roda todos os testes (app + servidor)
npm run test:coverage    # testes + relatório de cobertura (mínimo 70%)
npm run lint             # ESLint (análise estática)
npm run typecheck        # compilador do TypeScript, sem gerar arquivos
npm run check            # os três acima em sequência
```

Os testes não precisam de internet, de servidor ligado nem de celular: o
app roda numa rede falsa e o servidor é testado com um banco só na memória.
O relatório de cobertura em HTML fica em `coverage/index.html`. Resultados,
arquivos testados e o que cada teste verifica em
[`docs/etapa-08.md`](docs/etapa-08.md#4-testes-automatizados).

### Roteiros manuais

O roteiro completo de teste da navegação, incluindo teste com
TalkBack/VoiceOver, fonte grande e "Reduzir movimento", está em
[`docs/etapa-03.md`](docs/etapa-03.md#8-instruções-para-execução-e-teste-da-navegação).

Backend (Etapa 5): fluxo completo criar → visualizar → editar → apagar,
entradas inválidas e servidor desligado em
[`docs/etapa-05.md`](docs/etapa-05.md#7-instruções-para-execução-e-teste).

Serviço externo (Etapa 6): busca, carregando/sucesso/erro/sem resultado,
faixas, "Mais de ..." e envio da avaliação com o resumo do álbum em
[`docs/etapa-06.md`](docs/etapa-06.md#7-instruções-para-executar-e-testar).

Estado global e recurso nativo (Etapa 7): galeria, câmera (permitir,
negar, sem câmera), cancelar, remover e a foto aparecendo em Perfil,
Configurações, Feed e Nova avaliação em
[`docs/etapa-07.md`](docs/etapa-07.md#9-instruções-para-execução-e-teste).

Persistência (Etapa 4): roteiro em
[`docs/etapa-04.md`](docs/etapa-04.md#6-instruções-para-execução-e-teste),
incluindo como verificar os dados depois de fechar e reabrir o app.

Roteiro rápido da navegação: Login (teste a validação com campos vazios) → Criar conta →
voltar → Entrar → Feed → Buscar → Detalhe do álbum → Nova avaliação →
fechar com rascunho (confirmação) → publicar (aviso "Avaliação publicada")
→ Perfil → toque numa capa → Configurações → Sair da conta.

## Funcionalidades implementadas

### Etapa 8 — segurança, testes e qualidade de código

- **Sem informação sensível no código**: porta, senha das contas de
  demonstração, validade do token, limite de login, CORS e certificado
  vêm do `server/.env` (fora do Git); modelos em `server/.env.example` e
  `.env.example`.
- **Comunicação segura**: MusicBrainz e Cover Art Archive sempre em https
  (endereços centralizados em `src/services/endpoints.ts`); o app recusa
  backend em http fora do modo dev; o servidor sobe em https quando recebe
  certificado pelo `.env`.
- **Tokens**: no aparelho, a sessão fica no **SecureStore**
  (Keychain/Keystore) — a sessão antiga do AsyncStorage é migrada e
  apagada; no servidor, só o **hash SHA-256** do token, com **validade**
  (30 dias). Login com **limite de tentativas** (5 erros → 15 min).
- **Servidor dividido por responsabilidade** (`server/src/`: config,
  store, validação, segurança, middlewares, rotas) e montado separado de
  onde é ligado, para os testes.
- **Regras fora das telas**: validação de formulários em
  `src/validation/forms.ts` e a linha do tempo do álbum em
  `src/utils/albumHistory.ts`.
- **161 testes automatizados** (unitários, de componentes, de telas e da
  API) com **~95% de cobertura**; **ESLint** + **TypeScript** sem erros.
- Detalhes em [`docs/etapa-08.md`](docs/etapa-08.md).

### Etapa 7 — estado global e recurso nativo

- **Foto de perfil** tirada com a **câmera** ou escolhida da **galeria**,
  com recorte quadrado. Menu no Perfil (toque no avatar) e em
  Configurações: Tirar foto, Escolher da galeria, Remover foto.
- A foto é um **estado global** (`ProfilePhotoContext`): aparece ao mesmo
  tempo no Perfil, em Configurações, nos seus cartões do Feed e em
  "Publicando como" na Nova avaliação. Fica salva no aparelho, uma por conta.
- Permissão da câmera pedida só quando é usada; recusa, câmera
  indisponível, cancelamento e arquivo perdido têm cada um a sua resposta
  (diálogo com "Abrir Ajustes", aviso para usar a galeria, volta às
  iniciais).
- Detalhes em [`docs/etapa-07.md`](docs/etapa-07.md).

### Etapa 6 — integração com serviço externo

- Busca real de álbuns e EPs no **MusicBrainz** (título ou artista), com
  filtro Álbum/EP e consulta disparada 600 ms depois da última tecla.
- Capas reais da **Cover Art Archive** em todas as telas, com a inicial do
  título enquanto carrega ou quando não há capa.
- Detalhe do álbum com **lista de faixas** (duração, total em minutos,
  separação por disco) e **"Mais de <artista>"**, faixa de capas que leva
  a outros álbuns do mesmo artista.
- Estados de carregamento, sucesso, erro (com "Tentar de novo") e ausência
  de dados em cada consulta; respeito ao limite de 1 requisição/s do
  MusicBrainz, com nova tentativa automática quando ele responde 503.
- Avaliações enviadas ao backend com o resumo do álbum, para o Feed
  mostrar título, artista e capa sem consultar o serviço por cartão.
- Catálogo mock removido.
- Detalhes em [`docs/etapa-06.md`](docs/etapa-06.md).

### Etapa 5 — primeira versão funcional com backend

- Backend próprio (Node + Express) com cadastro, login (senha com hash,
  sessão por token) e CRUD de avaliações; regras garantidas no servidor
  (só o dono edita/apaga, uma avaliação por álbum, veredito binário, texto
  de 1 a 500 caracteres).
- Fluxo completo de negócio: entrar → publicar avaliação → ver no Detalhe,
  Perfil e Feed → editar → apagar, tudo passando pelo servidor.
- Feed social: avaliações de todos os usuários, com puxar para atualizar e
  cache no aparelho para quando o servidor não responde.
- Feedback de rede: "Entrando…/Publicando…/Salvando…", avisos de erro em
  vermelho, erros no próprio campo e faixa "Tentar de novo" no Feed.
- Detalhes em [`docs/etapa-05.md`](docs/etapa-05.md).

### Etapa 4 — persistência local

- Dados salvos no aparelho com AsyncStorage e recuperados ao reabrir o
  app: sessão (abre logado), avaliações, rascunhos, escutas e "Quero
  ouvir", separados por usuário.
- Avaliação agora pode ser editada e apagada; rascunho de avaliação é
  salvo enquanto se digita e recuperado depois.
- Detalhe do álbum: "Ouvi hoje", "Quero ouvir" e a linha do tempo "Sua
  história com o álbum" (escutas, avaliação, edição).
- Perfil: contadores de avaliações/escutas/lista, barra gostei × não
  gostei, gráfico de escutas por mês e filtro "Quero ouvir".
- Configurações: o que está salvo no aparelho e "Apagar meus dados".
- Detalhes em [`docs/etapa-04.md`](docs/etapa-04.md).

### Etapa 3 — navegação, UX e acessibilidade

- Fluxo completo de navegação com autenticação: grupo sem sessão
  (Login ⇄ **Criar conta**) e grupo com sessão (abas Feed/Buscar/Perfil,
  Detalhe do álbum, Nova avaliação em modal e **Configurações**), com
  **Sair da conta**. O Voltar do Android nunca leva a telas do outro grupo.
- Todas as telas acessíveis e com retorno (seta/×, gesto e Voltar do
  sistema); capas do Perfil levam ao Detalhe; estados vazios oferecem o
  próximo passo.
- Feedback visual: avisos ("Avaliação publicada", "Conta criada"…),
  diálogos de confirmação (descartar avaliação, sair), estados de
  pressionado, foco, erro, selecionado, desabilitado com motivo e
  carregando.
- Lei de Fitts: alvos de no mínimo 48dp, ação principal de 56dp em
  largura total e fixa no rodapé, ação destrutiva isolada.
- Acessibilidade: papéis, estados, rótulos e dicas para TalkBack/VoiceOver;
  contraste WCAG AA revisado; texto mínimo de 12pt acompanhando a fonte do
  sistema; informação nunca só por cor; respeito a "Reduzir movimento".
- Detalhes em [`docs/etapa-03.md`](docs/etapa-03.md).

### Etapa 2 — protótipo de interface

- Estrutura do projeto Expo + TypeScript, com navegação real entre as 6
  telas previstas na proposta: Login/Cadastro, Feed, Buscar, Detalhe do
  álbum, Nova avaliação e Perfil (pilha + abas, via React Navigation).
- Avaliação binária gostei/não gostei com crítica em texto livre (tela Nova
  avaliação), sem qualquer sistema de notas.
- Busca com filtro por texto e por tipo (Álbum/EP) sobre um catálogo mock.
- Perfil com estatísticas (avaliações, gostei, não gostei) e grade de
  álbuns avaliados, filtrável por veredito.
- Estado das avaliações compartilhado em memória (`ReviewsContext`) entre
  todas as telas durante o uso do app — sem persistência entre execuções,
  como previsto para esta etapa.
- Componentes de interface reutilizáveis (botão, capa de álbum, badge de
  veredito, alternador gostei/não gostei, campo de busca, item de lista) e
  layout adaptável a diferentes tamanhos de tela — detalhes em
  [`docs/etapa-02.md`](docs/etapa-02.md).

## Funcionalidades previstas (próximas etapas)

- Otimização de desempenho e build de publicação (com o backend
  publicado em https).

Roadmap completo em [`docs/arquitetura.md`](docs/arquitetura.md#evolução-por-etapa-roadmap).

## Limitações conhecidas (Etapa 8)

- O servidor roda no PC: o celular precisa estar na mesma rede, e em
  desenvolvimento a conexão com ele é http (https só com certificado no
  `.env`; num build de produção o app exige https).
- No navegador (`npm run web`) não existe SecureStore: lá a sessão fica no
  armazenamento do navegador.
- Escutas, "Quero ouvir", rascunhos e a foto de perfil continuam só no
  aparelho (outras pessoas não veem a sua foto).
- MusicBrainz limitado a 1 requisição por segundo; sem cache das consultas.
- Os bloqueios do limite de login ficam na memória do servidor
  (reiniciar o servidor zera a contagem).
