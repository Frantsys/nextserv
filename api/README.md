# NextServ API

Backend do NextServ: Java 21, Spring Boot 4.1, Spring Modulith, PostgreSQL 16 e Liquibase.

## Rodar

Requer Docker. Copie `.env.example` para `.env` e preencha `JWT_SECRET` e `POSTGRES_PASSWORD`.

```bash
docker compose up --build
```

Para rodar a aplicação fora do contêiner (requer Java 21), já com os estabelecimentos de exemplo:

```bash
docker compose up -d postgres mailpit
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

- Swagger: http://localhost:8080/swagger-ui.html
- Healthcheck: http://localhost:8080/actuator/health
- Emails enviados (Mailpit): http://localhost:8025

### Email de verdade

Por padrão, os emails (recuperação de senha, lembrete e aviso de cancelamento) param no Mailpit local. Para enviá-los, preencha no `.env` as variáveis `MAIL_*` com os dados do seu provedor de SMTP e reinicie a API. Use a porta com STARTTLS (em geral, 587): com `MAIL_USERNAME` preenchido, a API se recusa a enviar sem TLS. `MAIL_FROM` precisa ser um remetente aceito pelo provedor.

### Login com o Google

1. No [Google Cloud Console](https://console.cloud.google.com/), crie um projeto e configure a tela de consentimento OAuth, com os escopos `openid`, `email` e `profile`. Enquanto o app estiver em teste, só entram as contas cadastradas como usuários de teste.
2. Em **Credenciais**, crie um **ID do cliente OAuth** do tipo **Aplicativo da Web**. O mesmo serve para Android, iOS e web.
3. Em **URIs de redirecionamento autorizados**, cadastre `<API_PUBLIC_URL>/v1/api/auth/google/callback`, que por padrão é `http://localhost:8080/v1/api/auth/google/callback`.
4. Copie o ID e a chave secreta para `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` no `.env` e reinicie a API.

O navegador da pessoa precisa alcançar `API_PUBLIC_URL`. O Google só aceita `http` em `localhost`; em qualquer outro endereço, exige `https` e um domínio público, e não um IP.

## Testar

Requer Docker ativo: os testes sobem um PostgreSQL 16 com Testcontainers.

```bash
./mvnw verify
```

## Variáveis

| Variável | Padrão | Uso |
|---|---|---|
| `JWT_SECRET` | obrigatória | Assina os tokens; 32 bytes ou mais |
| `JWT_EXPIRATION` | `24h` | Validade do token |
| `POSTGRES_PASSWORD` | obrigatória | Senha do banco |
| `POSTGRES_USER`, `POSTGRES_DB` | `nextserv` | Usuário e nome do banco |
| `POSTGRES_PORT` | `5432` | Porta do banco na máquina local |
| `API_PORT` | `8080` | Porta da API publicada pelo compose |
| `APP_TIMEZONE` | `America/Fortaleza` | Fuso das datas e horas dos agendamentos |
| `CORS_ALLOWED_ORIGINS` | nenhuma; `http://localhost:8081` no perfil `dev`; `http://localhost:3000` (ou `WEB_PORT`) e `http://localhost:8081` no compose | Origens de onde o navegador pode chamar a API, separadas por vírgula |
| `SERVER_FORWARD_HEADERS_STRATEGY` | `none` | `native` atrás de um proxy, para o limite de tentativas usar o IP de cada pessoa. Só se a API for alcançável apenas pelo proxy |
| `API_PUBLIC_URL` | `http://localhost:8080` (ou `API_PORT`, no compose) | Endereço da API visto pelo navegador, para a volta do login com o Google |
| `MAIL_HOST`, `MAIL_PORT` | Mailpit no compose e no perfil `dev`; fora deles, nenhum e `587` | Servidor SMTP; sem `MAIL_HOST`, a recuperação de senha fica desligada e nenhum lembrete ou aviso é enviado |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | vazios | Acesso ao servidor SMTP |
| `MAIL_FROM` | `NextServ <nextserv@localhost>` | Remetente dos emails |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | vazios | Login com o Google; sem as duas, ele fica desligado |
| `SPRING_PROFILES_ACTIVE` | vazio | `dev` carrega os estabelecimentos de exemplo; ligue só em banco novo, porque um local já cadastrado com o mesmo nome impede a API de subir (no `.env`, vale só para o compose) |

Os contextos do Liquibase ficam em `spring.liquibase.contexts`. O padrão é `main`. Nunca deixe essa propriedade vazia: sem contexto, o Liquibase roda todos os changesets, inclusive o seed.

## Endpoints

Prefixo `/v1/api`.

| Rota | Acesso | Descrição |
|---|---|---|
| `POST /auth/register` | público | Cria a conta |
| `POST /auth/login` | público | Devolve o token |
| `GET /auth/me` | token | Conta logada |
| `PATCH /auth/me` | token | Altera `{username, phone, district, reminder_email}`; o que não vier fica como está |
| `GET /auth/me/export` | token | Tudo o que o app guarda da pessoa |
| `DELETE /auth/me` | token | Exclui a conta com `{password}` ou, em quem só entra com o Google, `{email}` |
| `GET` e `POST /people` | token | Família da conta: `{name, relationship}` |
| `PUT` e `DELETE /people/{id}` | token | Altera e tira da família |
| `GET /auth/options` | público | O que está configurado: `{"google": true, "password_recovery": true}` |
| `POST /auth/password/forgot` | público | Envia um código para `{email}`; 202 mesmo se a conta não existir |
| `POST /auth/password/reset` | público | Troca a senha com `{email, code, password}` e devolve o token |
| `GET /auth/google/start?redirect_uri=&code_challenge=` | público | Leva o navegador ao Google |
| `GET /auth/google/callback` | público | Volta do Google; leva a `redirect_uri` com `code` ou `error` |
| `POST /auth/google/token` | público | Troca `{code, code_verifier}` pelo token |
| `GET /establishments?query=&lat=&lng=&bbox=&favorites=&category=&openNow=&maxPrice=&minRating=&sort=&page=&size=` | público (`favorites=true` exige token) | Busca paginada; total em `X-Total-Count` |
| `GET /establishments/categories` | público | Categorias em uso, com `name` e `count`, da que tem mais locais à que tem menos |
| `GET /establishments/{id}` | público | Detalhes |
| `GET /establishments/{id}/availability?serviceId=&personId=` | público | Horários dos próximos 7 dias |
| `GET /my/establishments` | token | Locais cadastrados pela conta, do mais novo ao mais antigo |
| `GET /my/establishments/{id}` | token | Um deles |
| `POST /my/establishments` | token | Cadastra um local; a conta passa a ser a dona |
| `PUT /my/establishments/{id}` | token | Altera o local; o corpo substitui tudo |
| `GET /favorites` | token | Ids dos favoritos |
| `PUT` e `DELETE /favorites/{establishmentId}` | token | Marca e desmarca |
| `GET /establishments/{id}/reviews?page=&size=` | público | Avaliações com comentário, da mais recente à mais antiga; total em `X-Total-Count` |
| `GET /public-places` | público | Todos os órgãos públicos de Patos, por nome |
| `GET /public-places/{id}` | público | Um órgão |
| `GET /public-guides` | público | Guias "Como fazer", por título |
| `GET /schedules?from=&to=&canceled=` | token | Agendamentos da conta; `canceled=true` traz também os cancelados |
| `POST /schedules` | token | Agenda `{serviceId, day, start_time, personId}`; `personId` é opcional |
| `DELETE /schedules/{id}` | token | Cancela, antes do início |
| `GET /schedules/{id}/availability` | token | Horários para onde o agendamento pode ir |
| `PUT /schedules/{id}/time` | token | Remarca para `{day, start_time}`, antes do início |
| `PUT /schedules/{id}/rating` | token | Avalia `{stars, comment}`, depois do fim; `comment` é opcional |
| `GET /my/establishments/{id}/schedules` | token do dono | Quem agendou no local, de hoje em diante |
| `DELETE /my/establishments/{id}/schedules/{scheduleId}` | token do dono | Cancela com `{reason}`, antes do início, e avisa o cliente por email |

O token vai no header `Authorization: Bearer <token>`. Token inválido, expirado ou anterior à última troca de senha recebe 401 também nas rotas públicas.

Todo erro tem o mesmo formato:

```json
{"timestamp": "2030-01-10T09:00:00", "status": 400, "error": "Bad Request", "message": "Dados inválidos", "fields": {"email": "Informe um email válido."}}
```

## Regras que o cliente precisa conhecer

- **Área do mapa**: `bbox=minLng,minLat,maxLng,maxLat` limita a busca à área visível e combina com os outros filtros. `lat` e `lng` são sempre a posição da pessoa, nunca o centro do mapa.
- **Filtros da busca** combinam entre si: `category` é a categoria inteira, sem diferenciar acento nem maiúscula; `openNow=true`, só quem está atendendo agora; `maxPrice`, quem tem algum serviço até esse preço; `minRating`, de 1 a 5, só entre os avaliados. `sort=rating` ordena da maior nota à menor, com os sem avaliação no fim; sem ele, vale a distância ou, sem localização, o nome.
- **`proximity_meters`** é `null` quando a busca não traz `lat` e `lng`, e sempre em `GET /establishments/{id}`.
- **Tags** comparam todo o resultado filtrado, não só a página, e só existem com 2 ou mais estabelecimentos: `closer` (menor distância, exige localização), `best_price` (serviço mais barato) e `best_rating` (maior nota, só entre os avaliados). Cada uma vai para um único estabelecimento; no empate, o de menor id.
- **`rating`** é a média das avaliações, com uma casa decimal, e é `null` quando `rating_count` é 0.
- **Horários**: a availability devolve sempre 7 dias seguidos, a partir de hoje se ainda houver início futuro hoje, senão de amanhã. Os inícios são de hora em hora a partir da abertura de cada período de atendimento, desde que o serviço termine até o fim dele, e os que já passaram não aparecem. Dia com `times` vazio está fechado ou o serviço não cabe nele. `available: false` é horário ocupado no local ou, com token, na agenda da conta ou, com `personId`, na dessa pessoa da família.
- **Agendar** aceita só os inícios que a availability lista: fora deles, 400; ocupado, 409. `end_time` `0:00` é a meia-noite do fim do dia.
- **Cancelar** só antes do início (`cancelable: true`); depois, 409. Repetir um cancelamento responde 204.
- **Família**: até 10 pessoas por conta (depois, 409), com `relationship` `child`, `spouse`, `parent`, `sibling`, `grandparent` ou `other`. Cada pessoa tem os próprios horários: dois filhos podem ir a locais diferentes na mesma hora, mas ninguém tem dois horários ao mesmo tempo. O agendamento guarda uma cópia do nome em `person_name`, `null` quando é para a própria pessoa; mudar ou tirar alguém da família não altera o que já foi marcado.
- **Dados pessoais**: em `PATCH /auth/me`, `phone` e `district` vazios (`""`) apagam. O dono do local vê o nome e o telefone de quem agendou.
- **Excluir a conta** cancela os próximos agendamentos, tira do ar os locais da pessoa, avisando os clientes por email, e apaga dados pessoais, família, favoritos e comentários. Os atendimentos feitos e as notas ficam, sem identificar ninguém; na agenda do dono, aparecem como "Conta excluída". Senha ou email errado responde 400, e não 401. Não tem volta.
- **Remarcar** muda o mesmo agendamento: se o novo horário for recusado (400 ou 409), o antigo continua valendo. O preço e a duração são os combinados, mesmo que o serviço tenha mudado ou saído do local.
- **Cancelamento pelo dono**: o motivo é obrigatório, até 300 caracteres, e vai para o cliente em `cancel_reason`, com `canceled_by` `owner`. Repetir responde 204, sem trocar o motivo nem mandar outro email.
- **Lembrete**: sai por email cerca de 24 h antes, uma vez só. Quem marca ou remarca com menos de 24 h não recebe, nem quem desligou `reminder_email`. A API procura os próximos a cada 5 minutos e marca cada um no banco antes de enviar; por isso, se o servidor de email falhar naquele envio, esse lembrete não é repetido.
- **Avaliar** só depois do fim (`state: "done"`); antes, 409. São de 1 a 5 estrelas, e avaliar de novo troca a nota e o comentário, de até 500 caracteres. Os comentários são públicos, só com o primeiro nome da pessoa.
- **Cadastrar locais**: qualquer conta pode ter até 20 (depois, 409), e o local aparece na busca na hora. Local de outra conta, ou anterior ao cadastro e por isso sem dono, responde 404 em `/my/establishments`. O corpo, igual no `POST` e no `PUT`:

  ```json
  {"displayName": "Barbearia do Zé", "category": "Barbearia",
   "phone": "83999990000", "description": "Cortes e barba.",
   "address": {"city": "Natal", "district": "Tirol", "street": "Av. Afonso Pena", "number": 10, "zipCode": "59020-100"},
   "latitude": -5.79, "longitude": -35.21,
   "services": [{"id": null, "name": "Corte", "price": 40.00, "duration_minutes": 30}],
   "opening_hours": [{"day_of_week": 1, "opens_at": "08:00", "closes_at": "12:00"}]}
  ```

  A resposta é o mesmo corpo mais `id` e `slug`, que sai do nome no cadastro e não muda depois. `phone`, com DDD, e `description`, de até 500 caracteres, são opcionais. `number` 0 é sem número. São de 1 a 50 serviços, de 5 a 1440 minutos, e de 1 a 28 períodos, com horas em `HH:mm` e sem sobreposição no mesmo dia.
- **Editar serviços**: no `PUT`, serviço com `id` é alterado, sem `id` é criado, e o que não veio é removido: some da busca e não pode mais ser agendado. Os agendamentos já feitos não mudam, nem com a troca do horário de funcionamento. `id` que não é de um serviço atual do local responde 400.
- **Recuperação de senha**: o código tem 8 dígitos, vale por 15 minutos e por 5 tentativas, e serve uma vez só. Sai no máximo um email por minuto para cada conta; um pedido antes disso também responde 202, sem reenviar. Código errado, vencido ou usado responde 400 com `fields.code`.
- **Login com o Google**: `redirect_uri` é `nextserv://google` ou uma origem de `CORS_ALLOWED_ORIGINS` seguida de `/google`. `code_challenge` é o SHA-256 do `code_verifier` em base64url sem padding. A volta traz `code`, válido por 1 minuto, ou `error` com `access_denied` (a pessoa cancelou) ou `failed`.
- **Contas com o mesmo email**: o login com o Google entra na conta que já existe, se o email for do Gmail ou do Google Workspace; com outro email, volta `error=failed`, porque o Google não garante que ele ainda é da pessoa. Se o email dela nunca foi confirmado, a senha é apagada e os tokens caem, porque outra pessoa pode tê-la criado; a recuperação de senha cria uma nova.
- **Limite conhecido da recuperação**: quem sabe o email de alguém pode pedir códigos e errá-los de propósito, o que atrapalha a recuperação da pessoa, mas não dá acesso à conta.
- Uma rota que depende de email ou do Google responde 503 quando o servidor não os tem configurados.
- **Limite de tentativas**: login, cadastro, `password/forgot`, `password/reset`, `google/token` e a exclusão da conta somam 10 requisições por minuto por IP; depois disso, 429 com `Retry-After`. Vale o IP da conexão, pois `X-Forwarded-For` é ignorado por padrão: sem `SERVER_FORWARD_HEADERS_STRATEGY=native`, atrás de um proxy, ou do Docker Desktop, todos os clientes dividem o mesmo limite. A contagem fica na memória de cada instância.
- **CORS**: a versão web só funciona nas origens de `CORS_ALLOWED_ORIGINS`, com esquema e porta exatos; as demais recebem 403. O navegador pode ler `X-Total-Count` e `Retry-After`, e cookies não são aceitos. O app nativo não depende disso.
- O corpo das requisições é limitado a 64 KB.

## Serviços públicos

Os órgãos e guias são de Patos e entram pela migração `015`, com a fonte (`source`) e a data da consulta (`checked_on`) de cada um. Campo `null` é o que a fonte não informa. `type` é `clinic` (posto de saúde), `health`, `social`, `documents`, `justice`, `safety` ou `citizen`. `phone` pode ser curto, como `135`.

A atualização é manual: crie outra migração com um `UPDATE` pelo `name`, trocando também `checked_on`. Não altere a `015`, que já rodou.

## Horário de funcionamento

Fica na tabela `opening_hours`, com um ou mais períodos por dia da semana (1 é segunda, 7 é domingo). Dia sem período é fechado, e por isso o cadastro de um local exige pelo menos um período. Quem fecha à meia-noite usa `closes_at` `24:00`; se passar dela, o resto entra como um período do dia seguinte.

## Módulos

Pacotes em `com.unixforge.nextserv`: `auth`, `establishment`, `favorite`, `publicservice`, `schedule` e `shared` (erros, segurança e configuração). Um módulo só usa outro pela interface pública dele. Quem guarda algo de cada conta implementa `AccountData`, de `shared`, para entrar no arquivo baixado e na exclusão. O `ModularityTests` verifica os limites.

Cada módulo de negócio é dividido em camadas, e `LayeredArchitectureTests` impede que uma pule a outra:

| Pacote | Papel | Pode usar |
|---|---|---|
| `controller` | Rotas HTTP e validação dos parâmetros | `service`, `dto` |
| `service` | Regras de negócio e transações | `repository`, `model`, `dto` |
| `repository` | Consultas ao banco | `model` |
| `dto` | Corpo das requisições e respostas | `model` |
| `model` | Entidades | |

Para os outros módulos, `establishment` expõe as classes da raiz do pacote, e `favorite`, o pacote `service`.
