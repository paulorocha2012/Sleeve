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

Detalhes e justificativas técnicas completas em
[`docs/proposta.md`](docs/proposta.md), [`docs/arquitetura.md`](docs/arquitetura.md)
e, para o que foi implementado em cada etapa, em
[`docs/etapa-02.md`](docs/etapa-02.md) (protótipo de interface),
[`docs/etapa-03.md`](docs/etapa-03.md) (navegação, UX e acessibilidade) e
[`docs/etapa-04.md`](docs/etapa-04.md) (persistência local),
[`docs/etapa-05.md`](docs/etapa-05.md) (primeira versão com backend),
[`docs/etapa-06.md`](docs/etapa-06.md) (integração com o MusicBrainz) e
[`docs/etapa-07.md`](docs/etapa-07.md) (estado global e foto de perfil). O mapa do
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
npm --prefix server run reset   # só se você já rodou a Etapa 5: recria os dados de exemplo

npm run server           # terminal 1: backend na porta 3333
npm start                # terminal 2: app (Expo)
```

O app descobre sozinho o IP do PC pelo Expo. Se precisar de outro
endereço, crie um `.env` com `EXPO_PUBLIC_API_URL=http://<ip-do-pc>:3333`.
No Windows, permita o Node em **redes privadas** quando o firewall
perguntar.

O Metro abre um QR code no terminal/navegador — escaneie com o Expo Go para
rodar no celular, ou pressione `a`/`i` no terminal para abrir em um emulador
Android ou simulador iOS. Para rodar no navegador, instale uma vez o suporte
web (`npx expo install react-dom react-native-web @expo/metro-runtime`) e use
`npm run web`.

Contas de demonstração (criadas pelo servidor na primeira execução):
**paulo@sleeve.app / 123456** e **marina@sleeve.app / 123456**. Também dá
para criar conta pelo app. Para voltar o banco aos dados de exemplo:
`npm --prefix server run reset`.

## Instruções para teste

Ainda não há testes automatizados (previstos para uma etapa futura — ver
roadmap em `docs/arquitetura.md`). A verificação é manual; o roteiro
completo de teste da navegação, incluindo teste com TalkBack/VoiceOver,
fonte grande e "Reduzir movimento", está em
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

- Segurança e tratamento de erros, testes automatizados, otimização de
  desempenho e build de publicação.

Roadmap completo em [`docs/arquitetura.md`](docs/arquitetura.md#evolução-por-etapa-roadmap).

## Limitações conhecidas (Etapa 7)

- O servidor roda no PC: o celular precisa estar na mesma rede.
- Escutas, "Quero ouvir", rascunhos e a foto de perfil continuam só no
  aparelho (outras pessoas não veem a sua foto).
- MusicBrainz limitado a 1 requisição por segundo; sem cache das consultas.
- Sem testes automatizados ainda.
