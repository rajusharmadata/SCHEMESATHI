# SchemeSathi

Millions of people in India miss government schemes they qualify for, because the rules are buried in long official PDFs.

**SchemeSathi** lets a person ask a question in plain English or Hindi, for example *"I am a farmer in UP with 2 acres. What schemes can I get?"*, and answers **only from official scheme documents**, showing the **document and page** every answer came from. If the documents do not contain the answer, it says so instead of guessing.

This technique is called **RAG** (Retrieval-Augmented Generation). It is explained step by step in [docs/rag-implementation.md](docs/rag-implementation.md).

## Status

| Part | State |
|---|---|
| Backend (Spring Boot + GraphQL + PostgreSQL) | Written. See "What is verified" in [docs/decisions-and-roadmap.md](docs/decisions-and-roadmap.md) |
| Frontend (React: user site + admin site, Apollo Client) | Not started. Comes next. Integration guide: [docs/frontend-integration.md](docs/frontend-integration.md) |

## Tech stack

| Area | Choice |
|---|---|
| Language | Java 17 |
| Backend | Spring Boot 3.5, Spring for GraphQL (works with Apollo Client), Spring Security |
| Database | PostgreSQL + pgvector (Flyway migrations, Spring Data JPA) |
| Login | Users: Google sign-in. Admins: email and password. The server issues its own signed token |
| AI | Spring AI 1.1 with OpenAI (embeddings + chat) |
| PDF reading | Apache PDFBox |
| Frontend (next) | React with Apollo Client |

## Documentation

Start with [docs/README.md](docs/README.md). The short version:

| I want to... | Read |
|---|---|
| Run the project on my computer | [docs/getting-started.md](docs/getting-started.md) |
| Understand how the code is organised | [docs/architecture.md](docs/architecture.md) |
| Understand how RAG works here | [docs/rag-implementation.md](docs/rag-implementation.md) |
| See every API with examples | [docs/api-reference.md](docs/api-reference.md) |
| See the database tables | [docs/database.md](docs/database.md) |
| Understand login and admin access | [docs/security.md](docs/security.md) |
| Connect the React sites (Apollo, Google button, admin login) | [docs/frontend-integration.md](docs/frontend-integration.md) |
| Know the design decisions and what comes next | [docs/decisions-and-roadmap.md](docs/decisions-and-roadmap.md) |

## Folder structure

```
schemesathi/
├── backend/      Spring Boot application (this is what exists today)
│   ├── config/   Local secrets file (git-ignored) and its example
│   └── src/      Java code by feature, GraphQL schemas, database migrations
├── docs/         All documentation
├── docker-compose.yml   Local PostgreSQL with pgvector
├── frontend/     React apps: user site and admin site (to be added)
└── .github/      Automatic build and test on every push
```
