# NextServ API

Backend do NextServ: Java 21, Spring Boot 4.1, Spring Modulith, PostgreSQL 16 e Liquibase.

## Rodar

Requer Docker. Copie `.env.example` para `.env` e preencha `JWT_SECRET` e `POSTGRES_PASSWORD`.

```bash
docker compose up --build
```

Para rodar a aplicação fora do contêiner (requer Java 21), já com os estabelecimentos de exemplo:

```bash
docker compose up -d postgres
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

- Swagger: http://localhost:8080/swagger-ui.html
- Healthcheck: http://localhost:8080/actuator/health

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
| `SPRING_PROFILES_ACTIVE` | vazio | `dev` carrega os estabelecimentos de exemplo (no `.env`, vale só para o compose) |

Os contextos do Liquibase ficam em `spring.liquibase.contexts`. O padrão é `main`. Nunca deixe essa propriedade vazia: sem contexto, o Liquibase roda todos os changesets, inclusive o seed.

## Endpoints

Prefixo `/v1/api`.

| Rota | Acesso | Descrição |
|---|---|---|
| `POST /auth/register` | público | Cria a conta |
| `POST /auth/login` | público | Devolve o token |
| `GET /auth/me` | token | Conta logada |
| `GET /establishments?query=&lat=&lng=&favorites=&page=&size=` | público (`favorites=true` exige token) | Busca paginada; total em `X-Total-Count` |
| `GET /establishments/{id}` | público | Detalhes |
| `GET /establishments/{id}/availability?serviceId=&day=` | público | Horários livres |
| `GET /favorites` | token | Ids dos favoritos |
| `PUT` e `DELETE /favorites/{establishmentId}` | token | Marca e desmarca |
| `GET /schedules?from=&to=` | token | Agendamentos da conta |
| `POST /schedules` | token | Agenda `{serviceId, day, start_time}` |
| `DELETE /schedules/{id}` | token | Cancela |

O token vai no header `Authorization: Bearer <token>`. Token inválido ou expirado recebe 401 também nas rotas públicas.

Todo erro tem o mesmo formato:

```json
{"timestamp": "2030-01-10T09:00:00", "status": 400, "error": "Bad Request", "message": "Dados inválidos", "fields": {"email": "Informe um email válido."}}
```

## Regras que o cliente precisa conhecer

- **`proximity_meters`** é `null` quando a busca não traz `lat` e `lng`, e sempre em `GET /establishments/{id}`.
- **Tags** comparam todo o resultado filtrado, não só a página, e só existem com 2 ou mais estabelecimentos: `closer` (menor distância, exige localização), `best_price` (serviço mais barato) e `best_rating` (maior nota). Cada uma vai para um único estabelecimento; no empate, o de menor id.
- **Limite de tentativas**: login e cadastro somam 10 requisições por minuto por IP; depois disso, 429 com `Retry-After`. Vale o IP da conexão, pois `X-Forwarded-For` é ignorado: atrás de um proxy, ou do Docker Desktop, todos os clientes dividem o mesmo limite. A contagem fica na memória de cada instância.
- **CORS** não está configurado: o app nativo funciona, mas a versão web em outra origem será bloqueada pelo navegador até que ele seja liberado aqui.
- O corpo das requisições é limitado a 64 KB.

## Módulos

Pacotes em `com.unixforge.nextserv`: `auth`, `establishment`, `favorite`, `schedule` e `shared` (erros, segurança e configuração). Um módulo só usa outro pela interface pública dele, e `ModularityTests` verifica isso.

Cada módulo de negócio é dividido em camadas, e `LayeredArchitectureTests` impede que uma pule a outra:

| Pacote | Papel | Pode usar |
|---|---|---|
| `controller` | Rotas HTTP e validação dos parâmetros | `service`, `dto` |
| `service` | Regras de negócio e transações | `repository`, `model`, `dto` |
| `repository` | Consultas ao banco | `model` |
| `dto` | Corpo das requisições e respostas | `model` |
| `model` | Entidades | |

Para os outros módulos, `establishment` expõe as classes da raiz do pacote, e `favorite`, o pacote `service`.
