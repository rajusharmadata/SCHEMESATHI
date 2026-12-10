# Decisions, known limits and roadmap

## What is verified (and what is not)

This backend was written and checked in an environment where **Maven Central was blocked**, so the full Spring application could not be compiled or started there. Be clear about what that means.

**Verified by actually running it:**

| What | How |
|---|---|
| Database migrations work | `V1__init.sql` and then `V2__users.sql` were executed on a real PostgreSQL 16 with the pgvector extension, with a row written *before* `V2` to simulate an existing database |
| The `users` rules hold | Valid admin and Google user inserted. Each of these was rejected by the database: a user without a Google id, an admin with a Google id, a user with a password, an upper-case email, a duplicate email, a duplicate Google id, an unknown role, a new chat session for a user that does not exist. Deleting a user removed their conversations. The old row stayed readable |
| Java syntax | All 77 Java files (main and test) parse with `javac`. The only errors reported are missing libraries and Lombok-generated methods, which cannot exist without those jars. An injected syntax error was detected by the same check, so the check does work |
| Earlier work (before the login change) | GraphQL schema validated with `graphql-js`, vector search behaviour on PostgreSQL, text chunking logic. These parts were not touched by the login change except `auth.graphqls`, where only a comment changed |

**Not verified yet. Please check on your machine:**

| What | Why it is still open |
|---|---|
| The whole project compiles | Needs Maven Central. A small mistake in an import or a library method name is possible, most likely in the new login code (`JwtConfig`, `GoogleIdTokenVerifier`, `AccessTokenService`) |
| The 8 unit-test classes pass | Need JUnit and Mockito. They are written but have not been run |
| The server starts | Needs the libraries and a database. The settings are validated at startup, so a missing `JWT_SECRET` or `GOOGLE_CLIENT_ID` stops it with a clear message |
| A real Google login | Needs your Google Client ID and a browser |
| Real admin login, token validation on `/graphql`, `@PreAuthorize` on GraphQL methods, Hibernate's JSON column, real AI answers, PDF reading | Need the running system |

### First-run checklist

1. `cd backend && mvn test`. Everything should be green.
2. `mvn spring-boot:run`, then open `/actuator/health`.
3. Follow [getting-started.md](getting-started.md) through to the first answered question.
4. Try these on purpose, and confirm each result:
   - call `/graphql` with no token → HTTP 401
   - admin login with a wrong password 5 times, then the right one → 401 five times, then 429
   - log in with Google on the user site, then call `createScheme` → `FORBIDDEN`
   - open another user's `chatMessages` → `NOT_FOUND`
   - ask something no document covers → `answered: false`, and it appears in `unansweredQuestions`
   - upload a text file renamed to `.pdf` → HTTP 400

If a step fails, copy the **first** error from the log. Most issues will be small.

## Decisions and the reasons behind them

### Spring Boot 3.5.16 and Spring AI 1.1.8 (not Boot 4)
Spring Boot 3.5 stopped getting free security updates on **30 June 2026**, and 3.5.16 is its last release. Spring Boot 4 and Spring AI 2.0 already exist. We still start on 3.5 because this code could not be compiled while it was written, and for that situation the well-known 3.5 and Spring AI 1.1 APIs are the lower-risk choice. It is a deliberate, temporary decision. Upgrading to Boot 4 is on the roadmap and should be done once the project builds and passes tests, so every change after that can be checked. The code uses only mainstream APIs, and most of the upgrade is changing the versions and some starter names.

### Java 17
The minimum for Spring Boot 3, and what most employers run. Records and text blocks (both used here) already work in 17.

### A few REST endpoints inside a GraphQL project
GraphQL has no official file upload. Adding an unofficial multipart extension would mean extra libraries and extra risk. A single `POST` for the PDF is the standard practice. Everything else after login is GraphQL.

### Server-side GraphQL is Spring for GraphQL; Apollo is the client
Apollo Client (in the React sites) and Spring for GraphQL (in this server) follow the same GraphQL-over-HTTP standard, so they work together without extra setup. Apollo Server is a Node.js product and cannot replace the Java server; using it would mean rewriting the backend in another language for no gain. See [frontend-integration.md](frontend-integration.md).

### We own the login, with Google as the identity proof (replaces Supabase Auth)
The project no longer depends on a hosted auth provider. Users prove who they are with a Google ID token, which the server verifies against Google's public keys; admins use email and password. After either login the server issues **its own** JWT. Reason: the rest of the code has one login model (a signed token with `sub` and `role`), the database stays plain PostgreSQL, and nothing is tied to one vendor. Cost: we now own password hashing, lockout and token lifetime, which is why they are implemented carefully and tested.

### Login endpoints are REST, not GraphQL mutations
With a GraphQL login mutation, `/graphql` would have to be open to everyone and every resolver would need its own check, so one forgotten annotation would leak data. With REST login, `/graphql` stays deny-by-default.

### Admins are separate accounts, created by the server
Google users are always `USER`. An admin exists only if the server created the account from `ADMIN_EMAIL` and `ADMIN_PASSWORD`, and a database `CHECK` makes it impossible for one account to be both kinds. "Any Google account could become admin by mistake" is not possible.

### Access token only, no refresh token (yet)
A token lives 60 minutes. A refresh token needs its own table, rotation and revocation, and it is easy to get wrong. It is worth building together with the frontend, when the real login behaviour can be tested. Until then, expiry means "log in again", which is one click for Google users.

### Foreign keys added as `NOT VALID`
`V2` links `user_id` columns to `users`. `NOT VALID` enforces the rule for new data without failing on rows that existed before the table did. See [database.md](database.md#users-who-can-log-in).

### Background processing for PDFs
Reading a large PDF and creating hundreds of embeddings can take a minute. Doing it inside the upload request would hang the admin's browser and risk timeouts. The upload returns `202` and a status that the admin polls.

### Eligibility check is a question, not a rules engine
See [rag-implementation.md](rag-implementation.md#eligibility-check). Hard-coded rules go out of date. Answering from the documents stays correct as long as the documents are current.

### Validation lives in services, not in annotations
Rules such as "question at most 500 characters" are plain `if` statements in the service that owns them. They are easy to read, easy to unit test, and throw one kind of exception that is turned into one kind of GraphQL error.

### Entities are returned directly from GraphQL
No separate DTO layer for reads. The GraphQL schema already decides which fields are exposed (`userId`, for example, is never in the schema). Introduce DTOs when the API and the database shapes start to differ.

### Dates are plain ISO text in the schema
Avoids an extra scalar library whose version must match GraphQL Java. Clients parse them with `new Date(text)`.

### No `profiles` table
See [database.md](database.md#why-there-is-no-profiles-table).

## Known limits

| Limit | Effect | Planned fix |
|---|---|---|
| Scanned PDFs are not readable | Document becomes `FAILED` with a clear reason | OCR step |
| Follow-up questions are independent | "And the amount?" may not be found | Rewrite follow-ups into full questions using the conversation |
| The scheme name is copied into chunk labels | A scheme cannot be renamed, only deleted and recreated. That is why there is no `updateScheme` yet | Store only the scheme id in the labels and look the name up when answering |
| Server restart during processing | A document can stay `PROCESSING` forever. Delete it and upload again | On startup, mark old `PROCESSING` documents as `FAILED` (or use a job queue) |
| The processing queue is in memory | Same as above, and it works for a single server only | A persistent job queue when scaling out |
| No rate limiting | A user can send many costly questions, and login attempts are limited per admin account but not per IP address | Per-user and per-IP limits |
| Tokens cannot be revoked and last 60 minutes | A changed role or a stolen token stays valid until it expires | Short-lived access token plus a refresh token that can be revoked |
| No change-password or admin-management screen | An admin password is changed with SQL ([security.md](security.md#changing-an-admin-password)) | Admin screens |
| Hindi retrieval quality is unmeasured | May need a lower `min-similarity` | The evaluation set below |
| Some Hindi PDFs extract as garbage (old fonts) | Poor or empty answers | Check each upload; OCR as fallback |

## Roadmap

**Next: the React frontends** (two apps, both with Apollo Client, see [frontend-integration.md](frontend-integration.md)).
- **User site:** Google login, chat screen with source links, eligibility form, saved schemes, Hindi and English interface.
- **Admin site:** password login, schemes, PDF upload and status, unanswered questions.

**Then: quality and proof.** These are the items that turn the project from "works" into "measured":
1. **Evaluation set.** 20 to 30 real questions with known correct answers. Run them, report the accuracy, tune `min-similarity`, `top-k` and chunk size using the numbers.
2. **Rate limiting** per user and per IP, plus **refresh tokens with logout**.
3. **Integration tests** with a real database in a container (Testcontainers), including the GraphQL endpoint and the security rules.
4. **Deploy** with a public URL, plus the existing Docker image and GitHub Actions build.
5. Follow-up question rewriting, scanned-PDF support, update/rename scheme, startup clean-up of stuck documents.
6. **Upgrade** to Spring Boot 4 and Spring AI 2.
