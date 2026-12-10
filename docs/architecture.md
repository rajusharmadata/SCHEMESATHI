# Architecture

## The big picture

```
 User site  (React + Apollo Client) ─┐   Google ID token ──▶ POST /auth/google
                                     ├──(GraphQL + our login token)──▶  Spring Boot server ──▶ PostgreSQL + pgvector
 Admin site (React + Apollo Client) ─┘   email + password ─▶ POST /auth/admin/login      │
                                                                                         └───▶ OpenAI (embeddings + answers)
```

- The **React sites** never talk to the database or to OpenAI. They only talk to our server.
- The **server** logs people in, checks the login token, applies the rules, and talks to the database and the AI.
- **PostgreSQL** stores everything: users, our tables, and the searchable document chunks (pgvector).
- **Apollo Client** is the GraphQL library inside the React sites. The server side of GraphQL is Spring for GraphQL.

## Folder structure

The code is organised **by feature** first, and **by layer** inside each feature. Everything about chat lives in `chat/`, everything about schemes in `scheme/`. To change a feature you open one folder. To add a new feature, copy the same shape.

```
backend/
├── pom.xml
├── Dockerfile
├── config/
│   └── application-local.properties.example   Copy to application-local.properties (git-ignored) for secrets
└── src/
    ├── main/java/com/schemesathi/
    │   ├── SchemeSathiApplication.java
    │   ├── config/                    Settings and wiring
    │   │   ├── AppProperties.java       Our own "app.*" settings (checked at startup)
    │   │   ├── SecurityConfig.java      Deny-by-default rules, password hashing, CORS
    │   │   ├── JwtConfig.java           Signs and checks OUR login tokens
    │   │   ├── AsyncConfig.java         Background workers for PDF processing
    │   │   └── RagConfig.java           AI client and text chunker
    │   ├── common/exception/          Shared exceptions and GraphQL / REST error handlers
    │   ├── auth/                      Who is calling? Login for users (Google) and admins (password)
    │   │   ├── controller/              REST login endpoints: /auth/google, /auth/admin/login
    │   │   ├── service/                 AuthService (both logins), AdminBootstrap (first admin)
    │   │   ├── repository/              UserRepository
    │   │   ├── entity/                  User, Role
    │   │   ├── resolver/                "me" query
    │   │   ├── dto/                     Profile, AuthResponse, login requests
    │   │   └── security/                GoogleIdTokenVerifier, AccessTokenService, AppJwtConverter, CurrentUser
    │   ├── scheme/                    Government schemes
    │   ├── chat/                      Conversations, questions, eligibility check
    │   ├── document/                  PDF upload and indexing (the "I" in RAG)
    │   ├── rag/                       Searching and answering (the "R" and "G" in RAG)
    │   ├── saved/                     Bookmarked schemes
    │   └── unanswered/                Questions we could not answer (for admins)
    │        each feature above has:
    │          resolver/     GraphQL entrance (queries and mutations)
    │          service/      the rules
    │          repository/   database access
    │          entity/       database tables as Java classes (and their enums)
    │          dto/          inputs and outputs of the API
    ├── main/resources/
    │   ├── application.properties     All settings (no secrets; secrets come from the local file or environment)
    │   ├── db/migration/              V1__init.sql (schemes, chat, RAG tables), V2__users.sql (login accounts)
    │   └── graphql/                   The API definition, one folder per feature (same names as the Java packages)
    │       ├── auth/auth.graphqls
    │       ├── scheme/scheme.graphqls
    │       ├── chat/chat.graphqls
    │       ├── document/document.graphqls
    │       ├── saved/saved.graphqls
    │       └── unanswered/unanswered.graphqls
    └── test/java/...                  Same packages as the code they test
```

There are two REST areas, each with a `controller/` folder: **login** in `auth/` (so `/graphql` can stay locked for everyone who is not logged in) and **PDF upload** in `document/` (GraphQL cannot upload files). Everything else is a GraphQL resolver.

`rag/` is a pipeline (retrieve, augment, generate) and not a CRUD feature, so it stays flat.

### Adding a new feature (for example `notification`)

1. Create `notification/{resolver,service,repository,entity,dto}`.
2. Add `graphql/notification/notification.graphqls` and use `extend type Query` / `extend type Mutation`.
3. Add a Flyway file `V2__notifications.sql` if it needs a table.

## The three layers inside every feature

```
Resolver     ──▶   Service   ──▶   Repository
(API entrance)     (the rules)     (database access)
```

| Layer | Job | Must NOT |
|---|---|---|
| **Resolver** | Receives the request, finds out who is calling, calls one service method | Contain rules or database code |
| **Service** | Validates input, applies the business rules, coordinates work | Know anything about GraphQL or HTTP |
| **Repository** | Reads and writes the database | Contain rules |

Why this matters: when a rule changes (for example "questions can be 800 characters long"), you change exactly one place, the service. You never hunt through API code.

## Rules this project follows

1. **One door per outside system.** Only `rag/KnowledgeBase` talks to the vector store. Only `rag/AnswerGenerator` talks to the chat model. If we change vector database or AI provider, only those classes change.
2. **Users only see their own data.** Conversations are always looked up by *id and owner together* (`findByIdAndUserId`). Another user's conversation id simply returns "not found".
3. **Deny by default, admin actions marked in one visible place.** Every request needs a login token except the two login endpoints and the health check (`SecurityConfig`). Each admin method has `@PreAuthorize("hasRole('ADMIN')")` right on top of it.
4. **No transaction stays open while waiting for the AI.** `ChatService.ask` is deliberately not `@Transactional`. A slow AI call must never hold a database connection.
5. **The database is changed only by migrations.** Hibernate is set to `ddl-auto: none`, so it never alters tables behind your back.
6. **Secrets never live in code.** Everything secret comes from environment variables or the git-ignored `config/application-local.properties`.
7. **Error messages are safe.** Our own exceptions carry messages written for users. Any unexpected error becomes a generic `INTERNAL_ERROR`, so internal details never leak.

## What happens when a user asks a question

```
askQuestion mutation
   │
   ▼
ChatResolver              reads the token, gets the user id
   │
   ▼
ChatService.ask           1. check the question (not empty, not too long)
   │                      2. find or create the conversation (owned by this user)
   │                      3. save the user's message
   │──────────────────▶ RagService.answer          (see rag-implementation.md)
   │                      4. save the assistant's message with its sources
   │                      5. if unanswered: record it for admins
   ▼
Answer { sessionId, answered, text, sources }
```

## What happens when an admin uploads a PDF

```
POST /api/schemes/{id}/documents
   │
   ▼
DocumentUploadController     admin only
   │
   ▼
DocumentService.upload       checks it is really a PDF, saves a record with status PROCESSING,
   │                         hands the file to a background worker, returns "202 Accepted" at once
   ▼
DocumentProcessor (background)   PDF -> pages -> chunks -> embeddings -> vector store
                                 then sets the record to READY (or FAILED with a reason)
```

## Technology choices

| Choice | Why |
|---|---|
| **GraphQL** | The React app asks for exactly the fields each screen needs, with one endpoint and a typed schema that doubles as documentation. |
| **Spring Data JPA** | The standard way to talk to PostgreSQL from Spring. Simple repositories need almost no code. |
| **Flyway** | Database changes are numbered files kept in Git. Everyone's database ends up identical. |
| **Spring AI** | One API for embeddings, chat and vector search. Switching AI provider means changing dependencies and settings, not the code. |
| **pgvector inside PostgreSQL** | We already need PostgreSQL. A second database just for vectors would be extra cost and extra work. |
| **Google ID token + our own JWT** | Google proves who the person is, so we store no user passwords. We then issue our own token, so the rest of the server has one simple login model for users and admins. |
| **Password login for admins** | Admins are few and managed by us, so an account only we can create is safer than allowing any Google account. BCrypt hashing and a lock after repeated failures protect it. |
| **Lombok** | Removes repetitive getters and constructors. Used only for `@Getter`, `@RequiredArgsConstructor`, `@NoArgsConstructor` and `@Slf4j`. |

## Testing approach

Unit tests (no database, no network) cover the logic that matters most:

| Test | What it protects |
|---|---|
| `TextChunkerTest` | Chunks are never too long, always overlap, split correctly in Hindi too |
| `RagServiceTest` | No chunks found = no AI call. The AI says NOT_FOUND = honest "I don't know". AI failure = friendly error |
| `ChatServiceTest` | Unanswered questions are recorded. One user cannot use another user's conversation. Input limits |
| `EligibilityServiceTest` | The form becomes the right question. Invalid forms are rejected |
| `AppJwtConverterTest` | Only the token's `role` claim gives admin rights; a missing or unknown role never does |
| `AccessTokenServiceTest` | A token we issue is accepted by our decoder, expires on time, and a tampered token is rejected |
| `GoogleIdTokenVerifierTest` | A bad Google token is a 401, Google being unreachable is a 503, a token without email is refused |
| `AuthServiceTest` | Admin login: wrong password counted, 5 failures lock the account, same error for unknown emails. Google login: first login creates a user, an admin's email cannot be taken over |

Run them with `mvn test` inside `backend/`.
