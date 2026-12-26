# NextServ

App mobile e web para encontrar estabelecimentos próximos e agendar serviços. Feito com React Native e Expo.

## Stack

- [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/) com [Expo Router](https://docs.expo.dev/router/introduction/) (rotas por arquivos em `src/app`)
- React Native 0.86, React 19, TypeScript
- Mapa: [MapLibre](https://maplibre.org/) com os mapas do [OpenFreeMap](https://openfreemap.org/), sem chave nem cadastro
- Ícones: `lucide-react-native`, um a um em `src/icons.ts` (importe de `@/icons`) · Fontes: DM Sans e Manrope (`@expo-google-fonts`)

## Telas

| Rota | Tela |
|---|---|
| `/` | Boas-vindas |
| `/login` | Login |
| `/signup` | Cadastro |
| `/forgot-password` | Recuperar ou trocar a senha, com código por email |
| `/google` | Conclui o login com Google |
| `/account` | Conta: dados, trocar senha e sair |
| `/home` | Início: próximo horário, atalhos, serviços públicos e telefones de emergência |
| `/schedule` | Agenda: calendário do mês e agendamentos do dia |
| `/search` | Explorar: mapa, busca e filtros, de negócios ou de serviços públicos |
| `/establishment/[id]` | Detalhes do local; com `?service=`, abre o agendamento |
| `/public/[id]` | Órgão público: endereço, contato, horário e rota |
| `/public/guides` e `/public/guides/[id]` | Guias "Como fazer": documentos, custo e onde ir |
| qualquer outra | Página não encontrada |

`/home`, `/schedule` e `/search` ficam em `src/app/(tabs)`. A navegação é a `TabBar` no celular e o `AppHeader` a partir de 1024 px de largura.

**Dados:** contas, locais, favoritos e agendamentos vêm da [API](api/README.md), que precisa estar no ar.

**Acesso:** o token do login fica no SecureStore (celular) ou no `localStorage` (web). Também há o botão **Entrar como visitante**: visitante vê locais e horários, mas precisa entrar para agendar, favoritar e ver a agenda.

## Estrutura

```
src/
├── app/                 rotas do Expo Router: cada arquivo só aponta para a sua página
├── components/          Atomic Design
│   ├── atoms/           Txt, Touch, Appear, Button, IconButton, IconTile, Chip, Divider, Skeleton, Pin...
│   ├── molecules/       InputGroup, EstablishmentCard, ServiceItem, DayHours, Dialog, Notice...
│   ├── organisms/       LoginForm, PlaceForm, LocationPicker, EstablishmentList, Booking, Map, AppHeader...
│   ├── templates/       EntryLayout, MapLayout, PanelLayout, AgendaLayout
│   └── pages/           HomePage, SearchPage, SchedulePage, PlacesPage, PlacePage...
├── services/            chamadas à API, sessão, login e os dados de cada assunto
├── hooks/               useQuery, useSubmit, useFocusLater, useLocation, useLeaveGuard, useDesktop
├── utils/               formatos, datas, validação, formulário de locais, movimento e avisos
├── theme.ts             cores, tipografia, sombras e assets
└── types.ts             tipos (DTOs)
assets/nextserv/         logo, ícones, splash e imagens do app
```

Cada camada só importa das que estão abaixo dela:

| Camada | O que faz | Pode usar |
|---|---|---|
| `atoms` | Um elemento visual, sem regra de negócio | tema |
| `molecules` | Junta átomos; recebe tudo por props | átomos e moléculas |
| `organisms` | Um bloco completo da tela; pode buscar dados | até organismos, e `services` |
| `templates` | Só a disposição da tela, sem dados | até organismos |
| `pages` | Liga os dados e a navegação ao template | todas |

`hooks` e `utils` podem ser usados por qualquer camada; `services`, `hooks` e `utils` nunca importam componentes.

**Movimento:** tempos e curva ficam em `utils/motion.ts`. Use `Touch` no lugar de `Pressable` (transição ao tocar e passar o mouse), `Appear` para o que surge em uma tela já aberta e `pageEnter` nos templates, para a entrada da tela na web; no aparelho, quem anima as telas é o navegador nativo. Todos respeitam a opção de reduzir movimento do sistema.

Use o alias `@/` nos imports, por exemplo `@/components/atoms/Button`.

## Cadastro de locais

Em **Conta** (`/account`), quem entrou muda os dados pessoais, vê o histórico, cadastra a família para agendar por ela, desliga os lembretes, baixa os dados e exclui a conta.

Em **Conta → Meus locais** (`/places`), quem entrou cadastra e edita os próprios locais: dados, endereço, posição no mapa, telefone, descrição, serviços e horário de funcionamento. O local aparece na busca assim que é salvo. Em **Agendamentos** (`/places/<id>/schedules`), o dono vê quem marcou, de hoje em diante, e pode cancelar com um motivo.

## Como rodar

Instale as dependências:

```bash
npm install
```

### Endereço da API

`EXPO_PUBLIC_API_URL` é a origem da API, sem `/v1/api`. O padrão é `http://localhost:8080`. Para trocar, crie um `.env` na raiz (não versionado):

```properties
EXPO_PUBLIC_API_URL=https://api.exemplo.com
```

O valor é embutido no build: depois de mudar, reinicie o Metro ou gere o build de novo.

A versão web só funciona nas origens que a API libera em `CORS_ALLOWED_ORIGINS` (lista separada por vírgula). O padrão é `http://localhost:3000` e `http://localhost:8081` no Docker e `http://localhost:8081` no perfil `dev`.

### Mapa

`src/components/organisms/Map` tem uma versão para a web (`index.web.tsx`, com `maplibre-gl`) e outra para Android e iOS (`index.tsx`, com `@maplibre/maplibre-react-native`). O `npm install` copia o worker do mapa para `public/maplibre`, que não é versionada.

Na web, Explorar e as páginas de local e de órgão usam **um mapa só**, que passa de uma tela para a outra (`keepView`): abrir um local não baixa nem desenha o mapa de novo.

Para usar outro estilo ou servidor de mapas, defina `EXPO_PUBLIC_MAP_STYLE_URL` com o endereço de um estilo MapLibre. Os créditos que aparecem no canto do mapa são exigidos pela licença dos dados e não podem ser removidos.

### Projeto inteiro com Docker

Sobe a versão web do app, a [API](api/README.md) e o banco. Copie `api/.env.example` para `api/.env`, preencha `JWT_SECRET` e `POSTGRES_PASSWORD` e rode:

```bash
docker compose up --build
```

App em http://localhost:3000, API em http://localhost:8080 e os emails em http://localhost:8025. Requer Docker Compose 2.20 ou mais novo. Para trocar a porta do app, defina `WEB_PORT` no terminal ou em um `.env` na raiz. A porta da API (`API_PORT`) também deve ser trocada ali, e não em `api/.env`, porque o endereço da API fica gravado no build da versão web. Para usar outro endereço, defina `EXPO_PUBLIC_API_URL` no mesmo lugar.

Os locais de exemplo só aparecem com `SPRING_PROFILES_ACTIVE=dev` em `api/.env`.

### No navegador

Suba a API com os locais de exemplo (perfil `dev`, veja [api/README.md](api/README.md#rodar)) e rode:

```bash
npm run web
```

### No celular Android (development build)

O projeto usa o SDK 57. O Expo Go da Play Store é para o SDK 58, então ele **não** abre este projeto. Use uma development build.

Requisitos (Windows):

- [Android Studio](https://developer.android.com/studio) com Android SDK, Platform-Tools e Build-Tools
- **JDK 21.** O JDK 25 que vem com o Android Studio quebra a compilação do CMake das bibliotecas nativas.
- **CMake 3.30 ou mais novo** (SDK Manager → SDK Tools → CMake). O 3.22.1 entra em ciclo (`build.ninja still dirty`) no Windows. Depois do primeiro `prebuild`, aponte o build para ele em `android/local.properties`:

  ```properties
  cmake.dir=C\:\\Users\\<usuario>\\AppData\\Local\\Android\\Sdk\\cmake\\3.31.6
  ```

Com o celular conectado por USB e a depuração USB ativa:

```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"; npm run android
```

Isso instala o app no celular. Depois disso, só é preciso recompilar quando mudar alguma dependência nativa, o ícone ou o splash. No dia a dia, basta subir o Metro e encaminhar as portas do Metro e da API pelo USB:

```bash
npx expo start --dev-client
```

```bash
adb reverse tcp:8081 tcp:8081
adb reverse tcp:8080 tcp:8080
```

Quem já tinha o app instalado precisa recompilar uma vez, por causa do mapa, do `expo-crypto` e do `expo-secure-store`. O mapa precisa do Android 7 (API 24) ou mais novo.

### APK de release (sem depender do computador)

Gera um APK com o código embutido, assinado com a chave de teste (`debug.keystore`). A API precisa estar em HTTPS, porque o Android bloqueia HTTP em release:

```powershell
$env:EXPO_PUBLIC_API_URL = "https://api.exemplo.com"; $env:JAVA_HOME = "C:\Program Files\Java\jdk-21"; npx expo run:android --variant release
```

O APK fica em `android/app/build/outputs/apk/release/app-release.apk`. Para publicar na Play Store, é preciso configurar uma chave de assinatura própria.

A pasta `android/` é gerada pelo Expo (`npx expo prebuild`) e não é versionada.

## Pendências conhecidas

- `gray-map.png`, `splash.png` e `map-background.svg`, em `assets/nextserv`, não são mais usados e podem ser apagados. Os dois primeiros têm marca d'água do Adobe Stock.
- Os órgãos públicos e os guias são só de Patos e atualizados à mão, por migração (veja [api/README.md](api/README.md)). Alguns estão sem telefone, horário ou posição no mapa.
- O login com Google e a recuperação de senha só aparecem no app quando a API está configurada para eles (veja [api/README.md](api/README.md)).
