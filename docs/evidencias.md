# Evidências — Sleeve

> Este arquivo reúne, a cada etapa, prints/gravações e uma breve descrição
> do que foi demonstrado em funcionamento.

## Etapa 1 — Proposta e planejamento

Etapa de proposta e planejamento: sem funcionalidade de negócio para
demonstrar ainda. Evidência mínima desta etapa é o conteúdo de
`docs/proposta.md` (nome, problema, público-alvo, telas previstas, fluxo de
navegação, tecnologias e estrutura planejada).

## Etapa 2 — Protótipo de interface

Evidência principal desta etapa é o código-fonte em `src/` e `App.tsx`
(telas, navegação e componentes reais, rodando via `npm start`), conforme
`docs/etapa-02.md`.

Como evidência visual complementar, `docs/mockups/` traz capturas do app
em execução (bundle real da aplicação, não protótipo estático),
percorrendo o fluxo completo:

| Arquivo | Tela |
|---|---|
| `01-login.png` | Login / Cadastro (tela inicial) |
| `02-feed.png` | Feed de avaliações |
| `03-buscar.png` | Buscar, com filtro por tipo |
| `04-detalhe-album.png` | Detalhe do álbum |
| `05-nova-avaliacao.png` | Nova avaliação (estado inicial, botão desabilitado) |
| `05b-nova-avaliacao-gostei.png` | Nova avaliação com "Gostei" selecionado |
| `06-perfil.png` | Perfil, com estatísticas e grade filtrável |

As capturas não substituem o código-fonte: tudo o que aparece nelas é
renderizado pelos componentes em `src/`.

## Etapa 3 — Navegação, UX e acessibilidade

Evidência principal: código-fonte em `src/` (navegação em
`src/navigation/RootNavigator.tsx`, telas novas `SignUpScreen` e
`SettingsScreen`, componentes de acessibilidade e feedback em
`src/components/` e `src/feedback/`), descrito em `docs/etapa-03.md`.

Evidências complementares em `docs/mockups/etapa-03/`, feitas a partir do
bundle web real do app (viewport de celular 390×844) percorrendo o
roteiro de teste de `docs/etapa-03.md`:

- **`demo-navegacao.mp4`** (~70s): vídeo do roteiro completo — validação
  do login, cadastro, entrada, busca (com foco automático pela aba),
  filtros, detalhe, nova avaliação (cancelar com rascunho → confirmação →
  publicar), perfil, configurações e saída. Os círculos azuis marcam onde
  cada toque acontece.
- Capturas:

| Arquivo | O que mostra |
|---|---|
| `07-login-validacao.png` | Login com campos vazios: estado de erro + mensagens |
| `08-cadastro-validacao.png` | Tela nova "Criar conta" com validação de cada campo |
| `09-login-carregando.png` | Botão em estado de carregamento ("Entrando…") |
| `10-feed-boas-vindas.png` | Feed após entrar, com aviso de feedback e barra de abas |
| `11b-busca-foco-pela-aba.png` | Tocar na aba Buscar já foca o campo de busca (zona do polegar) |
| `11-busca-sem-resultado.png` | Buscar sem resultado: contagem, estado vazio e "Limpar busca e filtros" |
| `12-busca-filtro-ep.png` | Chips de filtro com estado selecionado (cor + check) |
| `13-detalhe-rodape-fixo.png` | Detalhe do álbum com a ação principal fixa no rodapé |
| `14-nova-avaliacao-dica.png` | Rodapé com "Cancelar" e "Publicar" (desabilitado, com a dica do que falta) |
| `15-descartar-confirmacao.png` | Diálogo "Descartar avaliação?" ao tocar em "Cancelar" com rascunho |
| `16-nova-avaliacao-pronta.png` | Seletor gostei/não gostei selecionado, botão habilitado |
| `17-avaliacao-publicada.png` | Volta ao Detalhe com o aviso e a própria avaliação destacada |
| `18-perfil.png` | Perfil com engrenagem de Configurações e grade tocável |
| `19-configuracoes.png` | Tela nova "Configurações" (conta, acessibilidade, sair) |
| `20-sair-confirmacao.png` | Confirmação antes de sair da conta |

## Etapa 4 — Persistência local

Evidência principal: código em `src/storage/` (acesso ao AsyncStorage e o
hook `usePersistentState`), nos contexts de `src/state/` (operações de
criar, atualizar e remover) e nas telas descritas em `docs/etapa-04.md`.

Capturas complementares em `docs/mockups/etapa-04/`, tiradas do bundle web
do app (390×844). Os dados ficam no `localStorage` do navegador, e a
captura 04 foi tirada depois de recarregar a página.

| Arquivo | O que mostra |
|---|---|
| `01-detalhe-historia.png` | Detalhe com "Ouvi hoje", "Quero ouvir" e a linha do tempo do álbum |
| `02-ouvi-hoje.png` | Escuta registrada: nova linha no topo da linha do tempo |
| `03-sair-com-rascunho.png` | Sair de uma avaliação começada: guardar rascunho, descartar ou continuar |
| `04-rascunho-recuperado-apos-reabrir.png` | Depois de recarregar, o rascunho volta preenchido |
| `05-editar-avaliacao.png` | Modo edição da avaliação já publicada |
| `06-apagar-avaliacao.png` | Confirmação antes de apagar a própria avaliação |
| `07-perfil-resumo.png` | Perfil com contadores, barra gostei × não gostei e escutas por mês |
| `08-perfil-quero-ouvir.png` | Grade filtrada pela lista "Quero ouvir" |
| `09-configuracoes-dados-salvos.png` | O que está salvo no aparelho e "Apagar meus dados" |

Observação: na captura 09, "Leitor de tela: Ativado" é como o navegador
automatizado usado nas capturas se apresenta, não uma configuração do app.

## Etapa 7 — Estado global e recurso nativo

Evidência principal: código em `src/state/ProfilePhotoContext.tsx`
(estado global), `src/services/photoPicker.ts` (câmera, galeria,
permissão e falhas), `src/components/ProfilePhotoMenu.tsx` e nas quatro
telas que usam a foto, descritas em `docs/etapa-07.md`.

Vídeo complementar: `docs/mockups/etapa-07/demo-foto-perfil.mp4` (46 s),
gravado com o bundle web do app (390×844): Perfil sem foto → escolher da
galeria → foto no Perfil e nos seus cartões do Feed → "Editando como" na
avaliação → recarregar a página (a foto continua) → Configurações →
Remover foto → iniciais de volta.

Observações: o ambiente de gravação não tinha acesso ao MusicBrainz, por
isso as capas aparecem com a inicial e o Detalhe mostra o aviso de
conexão (estados da Etapa 6). A recusa da permissão da câmera só pode ser
testada no celular (roteiro na seção 9 de `docs/etapa-07.md`).

## Etapa 8 — Segurança, testes e qualidade de código

A evidência principal é o próprio código (`server/src/`, `src/storage/secureStorage.ts`,
`src/services/endpoints.ts`), os testes (`**/__tests__/`) e as configurações
(`jest.config.js`, `eslint.config.js`, `.env.example`, `server/.env.example`).
Tudo reproduzível com `npm run check` (ver `docs/etapa-08.md`, seção 7).

- `mockups/etapa-08/resultado-testes.txt` — saída de `npm run test:coverage -- --verbose`:
  15 arquivos de teste, 161 testes passando, cada um com o tempo, e a tabela de
  cobertura arquivo por arquivo (94,85% das instruções; mínimo exigido: 70%).
- `mockups/etapa-08/resultado-lint.txt` — saída de `npm run typecheck` e
  `npm run lint` sem nenhum erro ou aviso.
