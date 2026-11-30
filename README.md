# 🏋️ Gym Management API

API REST desenvolvida para gerenciar uma academia: cadastro de alunos, cadastro de treinos e controle de matrículas. Permite matricular alunos em treinos, cancelar matrículas e consultar o histórico.

Este é o quarto projeto do meu portfólio de estudos em Java e Spring Boot. Diferente dos anteriores, o foco aqui não foi aprender conceitos novos, e sim ganhar velocidade e autonomia aplicando a mesma arquitetura (Controller → Service → Repository → DTO) de forma independente, em um contexto diferente.

💡 Problema que resolve

Academias que controlam matrículas em treinos de forma manual enfrentam problemas como:

- Permitir que um aluno se matricule duas vezes no mesmo treino
- Perder o controle de quem está matriculado em qual treino
- Falta de um cadastro centralizado de alunos e treinos

A Gym Management API resolve isso centralizando o cadastro de alunos, treinos e o controle de matrículas, com regras de negócio que impedem operações inválidas.

🛠️ Tecnologias utilizadas

- Java 21
- Spring Boot 4 e Spring Web MVC (API REST)
- Spring Data JPA
- Spring Security e autenticação JWT (JJWT)
- PostgreSQL no Neon, com migrações de schema pelo Flyway
- Bean Validation (validação de dados de entrada)
- Maven
- Docker multi-stage e deploy da API no Render
- Frontend React/Vite publicado no Cloudflare Pages

🏗️ Arquitetura

```text
Cliente / Cloudflare Pages
        ↓ HTTPS + JWT
API Spring Boot no Render
  Controller → Service → Repository
        ↓ JPA
Neon PostgreSQL (schema gerenciado pelo Flyway)
```

- **Controllers:** recebem requisições HTTP e devolvem respostas.
- **Services:** aplicam as regras de negócio, incluindo a prevenção de matrículas duplicadas.
- **Repositories:** acessam o banco via Spring Data JPA.
- **DTOs:** definem os dados aceitos e retornados pela API.
- **Security:** Spring Security valida JWTs; usuários comuns têm acesso somente de leitura aos recursos protegidos, enquanto operações administrativas exigem o papel `ADMIN`.
- **Flyway:** aplica as migrações versionadas em `src/main/resources/db/migration` no PostgreSQL.

Cada conta `USER` pode ser associada a um cadastro `Member` pelo mesmo e-mail. Listagens de membros e matrículas mostram somente os registros desse aluno; consultar o cadastro de outro aluno retorna `403`. Treinos formam um catálogo compartilhado. A migração Flyway V3 associa por e-mail os cadastros existentes compatíveis.

📦 Modelo de dados

Member
Campo	Tipo
id	Long
name	String
email	String
phone	String

Workout
Campo	Tipo
id	Long
name	String
description	String
duration	Integer (minutos)

Enrollment
Campo	Tipo
id	Long
enrollmentDate	LocalDateTime
member	Member (relacionamento @ManyToOne)
workout	Workout (relacionamento @ManyToOne)

🧠 Relacionamentos

Um Member pode se matricular em vários Workout, através de várias Enrollment
Um Workout pode ter vários Member matriculados, através de várias Enrollment
Enrollment é a entidade intermediária que resolve esse relacionamento N:N, guardando a data da matrícula

📌 Endpoints disponíveis

Health
Ação	Método	Rota
Verificar disponibilidade	GET	/health ou /api/health

Auth
Ação	Método	Rota
Registrar usuário	POST	/auth/register
Login	POST	/auth/login

Members
Ação	Método	Rota
Cadastrar aluno	POST	/members
Listar alunos	GET	/members
Buscar aluno por ID	GET	/members/{id}
Atualizar aluno	PUT	/members/{id}
Deletar aluno	DELETE	/members/{id}

Workouts
Ação	Método	Rota
Cadastrar treino	POST	/workouts
Listar treinos	GET	/workouts
Buscar treino por ID	GET	/workouts/{id}
Atualizar treino	PUT	/workouts/{id}
Deletar treino	DELETE	/workouts/{id}

Enrollments
Ação	Método	Rota
Matricular aluno em treino	POST	/enrollments
Listar matrículas	GET	/enrollments
Cancelar matrícula	DELETE	/enrollments/{id}

Permissões

- `/health` e `/api/health` são públicos e retornam `200 OK`
- `POST /auth/register` cria usuários com papel `USER` e retorna `200 OK` com um JWT
- `GET /members` e `GET /enrollments` retornam somente os dados associados ao aluno do token `USER`; `ADMIN` consulta todos
- `GET /workouts` exige JWT e oferece o catálogo compartilhado a `ADMIN` e `USER`
- `POST`, `PUT` e `DELETE` exigem token JWT de `ADMIN`

Exemplo — Matricular aluno em treino

POST /enrollments

```json
{
  "memberId": 1,
  "workoutId": 1
}
```

Resposta (201 Created)

```json
{
  "id": 1,
  "enrollmentDate": "2026-07-22T17:58:12.345678",
  "member": {
    "id": 1,
    "name": "Lucas Ferreira",
    "email": "lucas.ferreira@email.com",
    "phone": "11999998888"
  },
  "workout": {
    "id": 1,
    "name": "Treino de Força - Full Body",
    "description": "Treino focado em força com pesos livres",
    "duration": 60
  }
}
```

🔥 Regras de negócio

Regra	Comportamento
Aluno já matriculado no mesmo treino não pode se matricular de novo	400 Bad Request
Aluno inexistente	404 Not Found
Treino inexistente	404 Not Found

⚠️ Tratamento de erros

A API utiliza exceções customizadas, capturadas globalmente através de @RestControllerAdvice:

ResourceNotFoundException → devolve 404 Not Found (recurso não encontrado pelo ID)
BusinessRuleException → devolve 400 Bad Request (regra de negócio violada, como matrícula duplicada)
InvalidCredentialsException → devolve 401 Unauthorized (login com credenciais inválidas)

✅ Validações

Os DTOs de entrada possuem validação via Bean Validation:

name, email → @NotBlank
memberId, workoutId → @NotNull

Requisições que violam essas regras retornam 400 Bad Request automaticamente.

🖥️ Frontend (React + Vite)

O frontend fica em `frontend/` (React 18 + TypeScript + Vite + React Router + Axios) e é publicado no Cloudflare Pages. A API base é configurada pela variável `VITE_API_URL`:

- **Local:** sem `VITE_API_URL`, as chamadas usam URL relativa e o proxy do Vite (`/api` → `http://localhost:8080`) encaminha para o backend.
- **Produção:** defina `VITE_API_URL` nas variáveis de ambiente do Cloudflare Pages com a URL do seu serviço Render sem barra no final (ex.: `https://<seu-servico>.onrender.com`).

Deploy no Cloudflare Pages:

- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Variáveis de ambiente:** `VITE_API_URL=https://<seu-servico>.onrender.com`

O arquivo `frontend/public/_redirects` (`/* /index.html 200`) garante o fallback de SPA nas rotas do React Router.

Também existe um frontend estático legado em `src/main/resources/static`, servido pelo Spring Boot — mantenha-o apenas se ainda for usado.

- Adicione o domínio do Pages em `CORS_ALLOWED_ORIGINS` no Render (ex.: `https://gym.pages.dev`, `https://*.pages.dev`).
- Contas criadas pelo formulário recebem o papel `USER` (somente leitura). Para acesso administrativo, configure `ADMIN_EMAIL` e `ADMIN_PASSWORD` no Render; o usuário `ADMIN` é criado no primeiro startup.

🐳 Docker e deploy (Render)

O `Dockerfile` na raiz do projeto é um build multi-stage:
- Stage 1: `maven:3.9.9-eclipse-temurin-21-alpine` compila com `mvn clean package -DskipTests -B`
- Stage 2: `eclipse-temurin:21-jre-alpine` executa o JAR como `appuser` (sem privilégios), com heap de 384 MB e `UseSerialGC`, adequado ao limite de 512 MB
- `HEALTHCHECK` consulta `GET /health`; `.dockerignore` mantém credenciais locais e arquivos desnecessários fora do contexto de build

Construir e executar localmente:

```bash
docker build -t gym-management-api .
docker run -p 8080:8080 --env-file .env gym-management-api
```

No Render (serviço Docker):
- Caminho do Dockerfile: raiz do repositório
- Build command: `docker build -t gym-management-api .`
- Porta: `8080`
- Health check: `GET /health`
- Configure as variáveis de ambiente da tabela abaixo no painel do Render; não coloque credenciais no Dockerfile ou no repositório.

O frontend React é publicado separadamente no Cloudflare Pages (ver seção "Frontend"). Opcionalmente, o frontend estático legado em `src/main/resources/static` continua sendo servido pelo Spring Boot.

⚙️ Como rodar o projeto localmente

Pré-requisitos
- Java 21 instalado
- PostgreSQL local ou um banco PostgreSQL acessível
- Docker apenas se for executar a imagem

Passos
Clone o repositório

```bash
git clone <url-do-repositorio>
cd gym-management-api
```

Copie o arquivo de exemplo e preencha as credenciais locais (o `.env` é ignorado pelo git e carregado automaticamente):

```bash
cp .env.example .env
```

No PowerShell do Windows, use `Copy-Item .env.example .env`. Edite `.env` com os valores do seu banco local. Para Neon, copie a URL de conexão JDBC fornecida pelo painel e mantenha SSL habilitado; não publique a URL completa nem as credenciais.

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DB_URL` | Sim | URL JDBC PostgreSQL, por exemplo `jdbc:postgresql://<host>:5432/<database>?sslmode=require`. Obtenha o endereço do painel do seu provedor. |
| `DB_USER` | Sim | Usuário do banco. |
| `DB_PASSWORD` | Sim | Senha do banco; mantenha somente no `.env` local ou no gerenciador de variáveis do Render. |
| `JWT_SECRET` | Sim | Segredo em Base64 com no mínimo 32 bytes decodificados. Gere com `openssl rand -base64 32`. |
| `JWT_EXPIRATION_MS` | Não | Validade do JWT em milissegundos; padrão `86400000` (24 horas). |
| `ADMIN_EMAIL` | Não | E-mail do administrador inicial; padrão `admin@sistema.com`. |
| `ADMIN_PASSWORD` | Não | Quando definido, cria o usuário `ADMIN` no primeiro startup. Sem ele, o seed de administrador é ignorado. |
| `CORS_ALLOWED_ORIGINS` | Não | Origens permitidas separadas por vírgula; padrão permite localhost e subdomínios `pages.dev`. |
| `PORT` | Não | Porta HTTP; padrão `8080` (o Render fornece o valor em produção). |
| `VITE_API_URL` | Frontend | URL base da API no build do Cloudflare Pages, sem barra final; localmente pode ficar indefinida para usar o proxy do Vite. |

O `JWT_SECRET` deve ser uma chave Base64 com pelo menos 32 caracteres e decodificar para pelo menos 32 bytes. O usuário definido por `ADMIN_EMAIL`/`ADMIN_PASSWORD` é criado automaticamente na primeira execução com papel `ADMIN`.

Execute a aplicação:

```bash
./mvnw spring-boot:run
```

No Windows PowerShell, use `.\mvnw.cmd spring-boot:run`.

A API estará disponível em http://localhost:8080

Testando

Recomenda-se o uso do Postman ou Insomnia para testar os endpoints.

🧪 Testes automatizados

```bash
./mvnw clean verify
```

No Windows PowerShell, execute `.\mvnw.cmd clean verify`. A suíte usa H2 em memória e cobre:

- cadastro e login com JWT válido, tokens inválidos/adulterados/expirados e respostas de autenticação;
- bloqueio das operações administrativas para usuários `USER`;
- regras do domínio, como matrícula duplicada e referências inexistentes;
- contexto da aplicação e recursos estáticos.

Os testes não acessam o banco de produção.

🗺️ Próximos passos (roadmap)

 - Horários e disponibilidade de treinos
 - Histórico de frequência (check-in) do aluno

📝 O que aprendi construindo esse projeto

Esse projeto foi um exercício de repetição deliberada: aplicar, sem apoio, a mesma arquitetura já usada nos três projetos anteriores, em um domínio novo. Isso trouxe ganhos de:

- Velocidade para estruturar Entity, Repository, DTOs, Service e Controller de forma independente
- Reconhecimento mais rápido de erros mecânicos (rota mal configurada, tipo incompatível, anotação esquecida) sem precisar reaprender o conceito por trás
- Confiança para replicar o padrão de entidade intermediária (Enrollment) para resolver um relacionamento N:N, já na segunda vez sem tanta orientação
- Reforço do tratamento de exceções customizadas (ResourceNotFoundException, BusinessRuleException) e do critério para decidir qual usar em cada situação

Desenvolvido por Petterson Oliveira como parte do meu portfólio de estudos em Java e Spring Boot.

