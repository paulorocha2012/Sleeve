# Etapa 7 — Gerenciamento de estado global e recursos do dispositivo

Nesta etapa o Sleeve ganhou **foto de perfil**. A pessoa toca no círculo
com as iniciais (no Perfil ou em Configurações) e escolhe entre **tirar uma
foto com a câmera** ou **escolher uma da galeria**. A foto passa a aparecer
em quatro telas ao mesmo tempo — e é isso que a torna um **estado global**.

```text
              câmera / galeria do aparelho  (recurso nativo)
                           │
                           ▼
              services/photoPicker.ts   pede permissão, abre, copia o arquivo
                           │
                           ▼
              state/ProfilePhotoContext.tsx   (estado global: photoUri)
             ┌───────────┬───────────┴──────────┬────────────────┐
             ▼           ▼                      ▼                ▼
          Perfil   Configurações   Feed (suas avaliações)   Nova avaliação
```

Resumo das respostas pedidas no enunciado:

| Pergunta | Resposta curta |
|---|---|
| Qual estado foi tratado como global? | A foto de perfil da conta logada (`photoUri`, no `ProfilePhotoContext`). Também continuam globais os estados das etapas anteriores: sessão, avaliações, diário, álbuns e avisos. |
| Por que global? | A mesma foto é lida por quatro telas que não são pai e filho entre si; trocou numa, todas precisam mudar. |
| Qual recurso nativo? | Câmera e galeria de fotos, via `expo-image-picker`, e o sistema de arquivos do app, via `expo-file-system`. |
| Quais permissões? | Câmera (iOS e Android). A galeria usa o seletor do sistema, que não pede permissão no iOS 14+ e no Android 13+. |
| Como trata falhas? | Cada resultado tem uma resposta: cancelou → nada muda; negou → diálogo com "Pedir de novo" ou "Abrir Ajustes"; sem câmera → aviso para usar a galeria; erro → aviso vermelho; foto apagada do aparelho → voltam as iniciais. |

## 1. Mecanismo de gerenciamento de estado utilizado

**Context API do React** (`createContext` + `useContext`), o mesmo
mecanismo usado desde a Etapa 2. Não foi adicionada nenhuma biblioteca
(Redux, Zustand…): o app já organiza os dados assim, e cada contexto é um
arquivo pequeno que dá para explicar inteiro.

Como funciona, em três partes:

1. **Provider** — um componente que guarda o valor e envolve o app. Em
   `App.tsx`, o `ProfilePhotoProvider` fica logo abaixo do `AuthProvider`
   (precisa saber quem está logado) e acima de todas as telas.
2. **Hook** — `useProfilePhoto()` é como qualquer tela lê o valor. Não é
   preciso passar a foto de tela em tela por `props`.
3. **Persistência** — por dentro, o valor é guardado com o hook
   `usePersistentState` (Etapa 4): funciona como um `useState`, mas também
   grava no AsyncStorage. Por isso a foto continua lá depois de fechar o app.

Quando `choosePhoto` troca a foto, o Provider muda de valor e o React
redesenha **todas** as telas que chamaram `useProfilePhoto()`.

```text
App.tsx
SafeAreaProvider
└── AuthProvider              sessão
    └── ProfilePhotoProvider  foto de perfil  ← novo (Etapa 7)
        └── AlbumsProvider    álbuns já abertos
            └── ReviewsProvider   avaliações e rascunhos
                └── DiaryProvider escutas e "Quero ouvir"
                    └── FeedbackProvider  avisos
                        └── RootNavigator
```

O que o `ProfilePhotoContext` oferece:

| Nome | O que é |
|---|---|
| `photoUri` | Endereço da foto da conta logada no aparelho, ou `null` (mostrar as iniciais). |
| `choosePhoto('camera' \| 'library')` | Abre a câmera ou a galeria. Se der certo, troca a foto e apaga o arquivo da foto anterior. Devolve o resultado para a tela decidir o que mostrar. |
| `removePhoto()` | Volta para as iniciais e apaga o arquivo. |
| `forgetBrokenPhoto()` | Usado quando o `<Image>` não consegue abrir o arquivo (ele sumiu): esquece a foto. |

Formato salvo em `sleeve:fotos-perfil`: um objeto com **uma foto por
conta**, `{ "u1": "file:///…/avatar-1763861234567.jpg" }`. Se outra pessoa
entrar com outra conta no mesmo celular, ela não herda a foto de quem saiu.

## 2. Estados tratados como globais

| Contexto | Estado | Quem usa | Desde |
|---|---|---|---|
| `ProfilePhotoContext` | **foto de perfil** | Perfil, Configurações, Feed, Nova avaliação | **Etapa 7** |
| `AuthContext` | usuário logado + token | navegador (qual grupo de telas mostrar), todos os outros contextos, Perfil, Configurações | Etapa 3 |
| `ReviewsContext` | avaliações (backend) e rascunhos | Feed, Detalhe, Nova avaliação, Perfil, Configurações | Etapa 2 |
| `DiaryContext` | escutas e "Quero ouvir" | Detalhe, Perfil, Configurações | Etapa 4 |
| `AlbumsContext` | álbuns já abertos (resumo) | Detalhe, Perfil, Nova avaliação | Etapa 6 |
| `FeedbackContext` | aviso na tela ("Foto de perfil atualizada") | todas as telas | Etapa 3 |

## 3. Por que esses estados são globais

A regra usada no projeto: **um dado vira global quando telas diferentes,
que não estão uma dentro da outra, precisam ler ou mudar o mesmo valor.**
Se só uma tela usa, ele fica como estado local (`useState`) daquela tela.

Para a foto de perfil:

- **Quatro telas leem a mesma foto.** Perfil e Configurações mostram o
  avatar grande; o Feed mostra a foto nos cartões das suas avaliações; a
  Nova avaliação mostra "Publicando como [foto] Paulo R.".
- **Duas telas mudam a foto.** O menu existe no Perfil e em Configurações.
  Se você remove a foto em Configurações e volta para o Perfil, ele já
  aparece com as iniciais — sem recarregar nada.
- **Essas telas não são pai e filho.** Feed e Perfil são abas irmãs;
  Configurações e Nova avaliação são telas da pilha. Passar a foto por
  `props` exigiria levar o valor até o navegador e descer por cada rota.
- **O valor precisa sobreviver ao fechar o app.** Guardar num lugar só
  (o Provider + AsyncStorage) evita que cada tela leia e grave o
  armazenamento por conta própria e fique com uma versão diferente.

Para comparar, o que **ficou local** nesta etapa (de propósito):

| Estado local | Onde | Por que não é global |
|---|---|---|
| `photoMenu` (menu aberto ou fechado) | Perfil, Configurações | Só importa para a tela que abriu o menu. |
| `denied` (permissão negada, mostrar o diálogo) | `ProfilePhotoMenu` | Só existe enquanto o diálogo está na tela. |

Os outros contextos seguem a mesma regra: a sessão decide o que o
navegador mostra e é lida por todos os outros contextos; as avaliações
aparecem no Feed, no Detalhe e no Perfil ao mesmo tempo; as escutas mudam
no Detalhe e aparecem no gráfico do Perfil.

## 4. Recurso nativo utilizado

**Câmera e galeria de fotos do aparelho**, com a biblioteca
`expo-image-picker` (abre a câmera ou o seletor de fotos do próprio
sistema, com recorte quadrado). Junto, o **sistema de arquivos do app**,
com `expo-file-system`, para guardar a foto escolhida.

Toda a parte nativa fica em `src/services/photoPicker.ts`:

| Função | O que faz |
|---|---|
| `pickPhoto(source)` | Pede a permissão (câmera), abre a câmera ou a galeria com `allowsEditing: true`, `aspect: [1, 1]` e `quality: 0.5`, e devolve um `PickResult`. |
| `keepPhoto(asset)` | Copia o arquivo da pasta temporária (cache) para a pasta de documentos do app, com um nome novo a cada troca. |
| `deletePhoto(uri)` | Apaga do aparelho a foto que deixou de ser usada. |

O `PickResult` é a forma de a tela saber o que aconteceu:

```ts
type PickResult =
  | { status: 'ok'; uri: string }
  | { status: 'canceled' }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unavailable' }
  | { status: 'error'; message: string };
```

**Por que copiar o arquivo?** A câmera e a galeria devolvem a foto numa
pasta de cache, que o sistema pode limpar quando falta espaço. A pasta de
documentos do app (`Paths.document`) só é apagada se o app for
desinstalado. O nome novo a cada troca (`avatar-<horário>.jpg`) evita que o
`<Image>` continue mostrando a foto antiga que ele guardou em cache.

## 5. Justificativa da escolha do recurso

- **Pertence ao projeto.** O Sleeve tem contas e caráter social; uma foto
  de perfil é o que se espera nesse tipo de app (Letterboxd, Last.fm). A
  foto de perfil já estava prevista para esta etapa no roadmap
  (`docs/arquitetura.md`).
- **Integração real com a aplicação.** A foto não fica isolada numa tela
  de teste: troca o avatar do Perfil, entra nos cartões do Feed e na tela
  de escrever a crítica, e some com "Apagar meus dados".
- **Tem permissões e falhas para tratar**, que é o que o enunciado pede
  para explicar: permissão da câmera, recusa, aparelho sem câmera,
  cancelamento, arquivo que some.
- **Funciona no Expo Go** (no iPhone usado para testar), sem precisar
  gerar um build próprio do app.
- **Responde à avaliação oral** (pouca coisa visual/interativa): o perfil
  passa a ter algo da pessoa.

Alternativas consideradas: compartilhar avaliação (simples, mas não pede
permissão nenhuma), lembrete por notificação do "Quero ouvir" e leitura do
código de barras do CD. A foto de perfil foi escolhida junto com o aluno
por casar com a parte de estado global da etapa.

**Decisão: a foto fica só no celular.** Ela não é enviada ao backend.
Por isso, no Feed, os cartões de outras pessoas continuam com as iniciais.
Enviar a foto ao servidor fica como possibilidade futura (ver Limitações).

## 6. Permissões necessárias

| Recurso | iOS | Android | Quando é pedida |
|---|---|---|---|
| Câmera | `NSCameraUsageDescription` | `android.permission.CAMERA` | Na primeira vez que a pessoa toca em **Tirar foto**. |
| Galeria | nenhuma no iOS 14+ (seletor do sistema, PHPicker) | nenhuma no Android 13+ (Photo Picker). Até o Android 12 a biblioteca declara `READ_EXTERNAL_STORAGE` | Não é pedida pelo app. |
| Microfone | bloqueado (`microphonePermission: false`) | `RECORD_AUDIO` removida | Nunca — o app não grava vídeo. |
| Arquivos do app | nenhuma | nenhuma | A pasta de documentos é do próprio app. |

**Por que a galeria não pede permissão?** Nos sistemas atuais, o seletor
de fotos roda fora do app: quem mostra as fotos é o sistema, e o Sleeve só
recebe a foto que a pessoa escolheu. Pedir acesso à galeria inteira seria
pedir mais do que o app precisa.

Os textos que aparecem no pedido do sistema estão no `app.json`, no plugin
do `expo-image-picker`:

```json
["expo-image-picker", {
  "cameraPermission": "O Sleeve usa a câmera para tirar a sua foto de perfil.",
  "photosPermission": "O Sleeve usa suas fotos para você escolher a foto de perfil.",
  "microphonePermission": false
}]
```

No **Expo Go** o pedido mostra o texto do próprio Expo Go (o app que está
rodando é ele). Os textos do `app.json` entram quando o Sleeve for gerado
como app próprio (build da Etapa 10).

## 7. Fluxo de utilização do recurso

Exemplo: tirar uma foto pela primeira vez.

```text
ProfileScreen         toca no avatar → setPhotoMenu(true)
ProfilePhotoMenu      "Tirar foto" → fecha o menu → espera 400 ms
                      (o iOS não abre a câmera com um Modal ainda fechando)
ProfilePhotoContext   choosePhoto('camera')
photoPicker.ts        requestCameraPermissionsAsync()
                        └ 1ª vez: o sistema pergunta → "Permitir"
                      launchCameraAsync({ allowsEditing, aspect: [1, 1], quality: 0.5 })
                        └ tira a foto → recorta o quadrado → "Usar foto"
                      keepPhoto: copia do cache para Documentos/avatar-<horário>.jpg
                      ← { status: 'ok', uri }
ProfilePhotoContext   apaga a foto antiga (se houver) → setPhotos({ ...,[userId]: uri })
usePersistentState    grava 'sleeve:fotos-perfil' no AsyncStorage
                      ↓ o valor do Provider mudou: todas as telas que leem redesenham
ProfileScreen         avatar com a foto
FeedScreen            seus cartões com a foto
NewReviewScreen       "Publicando como [foto] Paulo R."
SettingsScreen        miniatura na linha "Foto de perfil"
ProfilePhotoMenu      aviso verde "Foto de perfil atualizada"
```

Escolher da galeria é igual, sem o pedido de permissão. Remover a foto:
menu → **Remover foto** (só aparece se houver foto) → `removePhoto()` →
apaga o arquivo → as quatro telas voltam às iniciais → aviso "Foto removida".

Ao abrir o app de novo, o `usePersistentState` lê `sleeve:fotos-perfil` e
a foto já aparece.

## 8. Tratamento de falhas e indisponibilidade

| Situação | O que acontece no código | O que a pessoa vê |
|---|---|---|
| Fecha a câmera/galeria sem escolher | `result.canceled` → `{ status: 'canceled' }` | Nada muda e nenhum aviso aparece (ela desistiu de propósito). |
| Nega a câmera, mas o sistema ainda deixa perguntar (Android) | `{ status: 'denied', canAskAgain: true }` | Diálogo "Sem acesso à câmera" com **Pedir de novo** e **Agora não**, lembrando que a galeria continua disponível. |
| Câmera negada de vez (iOS depois da 1ª recusa, Android com "não perguntar de novo") | `{ status: 'denied', canAskAgain: false }` | Mesmo diálogo, com **Abrir Ajustes** (`Linking.openSettings()`), que leva direto à tela de permissões do app. |
| Aparelho sem câmera (simulador do iOS) ou câmera que não abre | `launchCameraAsync` lança erro → `{ status: 'unavailable' }` | Aviso vermelho: "A câmera não está disponível neste aparelho. Escolha uma foto da galeria." |
| Galeria não abre | erro → `{ status: 'error' }` | Aviso vermelho "Não foi possível abrir a galeria." |
| Falha ao copiar o arquivo | `copySync` lança erro → `{ status: 'error' }` | Aviso vermelho com a mensagem; a foto anterior continua. |
| Foto grande demais no navegador (versão web) | limite de ~1,5 MB → `{ status: 'error' }` | "Essa imagem é grande demais. Escolha uma menor." |
| O arquivo da foto sumiu do aparelho | `<Image onError>` → `forgetBrokenPhoto()` | Voltam as iniciais (que já ficam por baixo da foto, como na capa dos álbuns). |
| "Abrir Ajustes" falha | `.catch` do `openSettings` | Aviso "Não foi possível abrir os Ajustes." |
| Gravar no AsyncStorage falha | `saveJSON` já trata (Etapa 4) | A foto vale até fechar o app. |

Em nenhum caso o app trava ou fica numa tela sem saída: sem câmera, a
pessoa sempre tem a galeria; sem foto, sempre há as iniciais.

## 9. Instruções para execução e teste

Os dois pacotes novos já estão no `package.json`. Basta:

```bash
npm install
npm run server:install
npm run server       # terminal 1
npm start            # terminal 2 → QR code no Expo Go
```

(Se o `npm install` reclamar de versões, rode `npx expo install --fix`.)

Entre com **paulo@sleeve.app / (senha do `DEMO_PASSWORD`)**.

### Roteiro de teste

1. **Galeria** — Perfil → toque no círculo "PR" (tem uma câmera azul no
   canto) → **Escolher da galeria** → escolha uma foto → ajuste o
   quadrado → confirme. Aviso "Foto de perfil atualizada" e a foto no
   lugar das iniciais.
2. **Estado global** — sem fazer mais nada, abra:
   - **Feed**: os cartões assinados "Você" estão com a foto; os da
     Marina S. continuam com as iniciais "MS".
   - **Configurações** (engrenagem): linha "Foto de perfil" com a miniatura.
   - **Nova avaliação** (Detalhe de um álbum → Avaliar/Editar): "Publicando
     como [foto] Paulo R.".
3. **Persistência** — feche o Expo Go por completo e abra de novo: a foto
   continua.
4. **Câmera — permitir** — menu → **Tirar foto** → o sistema pergunta
   sobre a câmera → **Permitir** → tire a foto → "Usar foto". A foto nova
   substitui a anterior em todas as telas.
5. **Cancelar** — menu → Escolher da galeria → feche sem escolher. Nada
   muda e não aparece aviso.
6. **Câmera — negar** — no iPhone: Ajustes → Expo Go → desligue
   **Câmera**. Volte ao app → menu → Tirar foto → diálogo "Sem acesso à
   câmera" → **Abrir Ajustes** leva à tela de permissões. (No Android:
   negue no pedido → aparece **Pedir de novo**; negue de novo marcando
   "não perguntar" → aparece **Abrir Ajustes**.)
7. **Sem câmera** — num simulador do iOS (que não tem câmera): Tirar foto
   → aviso vermelho sugerindo a galeria.
8. **Remover** — Configurações → Foto de perfil → **Remover foto** → volte
   ao Perfil: iniciais de novo, sem recarregar.
9. **Uma foto por conta** — com foto, saia da conta e entre com
   **marina@sleeve.app / (senha do `DEMO_PASSWORD`)**: o perfil dela aparece com "MS". Saia e
   entre como Paulo: a foto dele volta.
10. **Apagar meus dados** — Configurações → Apagar meus dados → a foto
    também é apagada.

### Evidência

`docs/mockups/etapa-07/demo-foto-perfil.mp4` (46 s): login → Perfil sem
foto → escolher da galeria → aviso → Feed com a foto nos seus cartões →
"Editando como" na avaliação → recarregar (a foto continua) → Configurações
→ Remover foto → Perfil com as iniciais.

O vídeo foi gravado com a versão web do app (390×844), num ambiente sem
acesso ao MusicBrainz: por isso as capas aparecem com a inicial e o Detalhe
mostra "Sem conexão com o MusicBrainz" — os mesmos estados de reserva da
Etapa 6. No navegador, "Escolher da galeria" abre o seletor de arquivos.
A recusa de permissão (passo 6) só existe no celular.

## 10. Arquivos novos e alterados

| Arquivo | O que mudou |
|---|---|
| `src/services/photoPicker.ts` | **Novo.** Recurso nativo: permissão, câmera, galeria, cópia e remoção do arquivo, `PickResult`. |
| `src/state/ProfilePhotoContext.tsx` | **Novo.** Estado global da foto, salvo em `sleeve:fotos-perfil`. |
| `src/components/Avatar.tsx` | **Novo.** Círculo com foto e iniciais por baixo; `initialsOf` saiu do Perfil para cá. |
| `src/components/ProfilePhotoMenu.tsx` | **Novo.** Menu (Tirar foto / Galeria / Remover / Cancelar) e as respostas para cada resultado. |
| `App.tsx` | `ProfilePhotoProvider` abaixo do `AuthProvider`. |
| `src/storage/storage.ts` | Chave `profilePhotos`. |
| `src/screens/ProfileScreen.tsx` | Avatar tocável com a câmera no canto; abre o menu. |
| `src/screens/SettingsScreen.tsx` | Linha "Foto de perfil"; "Apagar meus dados" também remove a foto. |
| `src/screens/FeedScreen.tsx` | Linha do autor com avatar no fim de cada cartão (foto nas suas avaliações). |
| `src/screens/NewReviewScreen.tsx` | "Publicando como / Editando como" com o avatar. |
| `app.json` | Plugin `expo-image-picker` com os textos das permissões e o microfone bloqueado. |
| `package.json` | `expo-image-picker` e `expo-file-system` (versões do SDK 58). |

## 11. Limitações

- **A foto fica só neste celular.** Outras pessoas não a veem, e ela não
  acompanha a conta em outro aparelho. Para isso seria preciso enviar a
  imagem ao backend (rota de upload e armazenamento no servidor).
- **Sem recorte nem redução próprios:** o recorte quadrado é o do sistema
  e a compressão é `quality: 0.5`; a foto não é redimensionada.
- **Expo Go:** o texto do pedido de permissão é o do Expo Go, não o do
  Sleeve (ver seção 6).
- **Android pode fechar o app enquanto a câmera está aberta** (pouca
  memória). Nesse caso a foto tirada é perdida e é só tentar de novo; a
  recuperação com `getPendingResultAsync` não foi implementada.
