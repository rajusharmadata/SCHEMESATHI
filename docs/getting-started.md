# Getting started

This guide takes you from nothing to a working server and your first answered question.

## What you need

- **Java 17** (or newer) and **Maven 3.9+** (IntelliJ IDEA already includes Maven)
- **Docker** (for a local PostgreSQL with the pgvector extension), or any PostgreSQL 14+ that has pgvector installed
- An **OpenAI API key** (embeddings and answers use it; a small test costs a few cents)
- A **Google OAuth Client ID**, only for "Sign in with Google" on the user site. You can skip it while you test with the admin account, but the server still needs *some* value for `GOOGLE_CLIENT_ID` to start (any text works until you set it up)

## Step 1: Start PostgreSQL

From the project root:

```bash
docker compose up -d
```

This starts PostgreSQL 16 with pgvector on `localhost:5432` (database, user and password are all `schemesathi`, for local use only). You do **not** create tables by hand; the server creates them on first start (see [database.md](database.md)).

Using your own PostgreSQL instead? The extension must be installed on the server (the migration runs `CREATE EXTENSION vector`). On a managed database, enable pgvector in its settings first.

## Step 2: Configure the backend

```bash
cd backend
cp config/application-local.properties.example config/application-local.properties
```

Open `config/application-local.properties` and fill in your values. All other settings live in `src/main/resources/application.properties`, which has no secrets and is committed to Git.

| Variable | What to put |
|---|---|
| `DATABASE_URL` | `jdbc:postgresql://localhost:5432/schemesathi` |
| `DATABASE_USERNAME` / `DATABASE_PASSWORD` | `schemesathi` / `schemesathi` for the Docker database |
| `JWT_SECRET` | A long random text, at least 32 characters. Create one with `openssl rand -base64 48` |
| `GOOGLE_CLIENT_ID` | The Client ID from Google Cloud Console. See [frontend-integration.md](frontend-integration.md#one-time-google-setup) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | The first admin. The password needs at least 12 characters |
| `OPENAI_API_KEY` | Your OpenAI key |
| `GRAPHIQL_ENABLED` | `true` for local work (a browser playground for the API) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:5174` (user site, admin site) |

`config/application-local.properties` is listed in `.gitignore`, so your secrets are never committed. In Docker or production, set the same names as environment variables instead.

## Step 3: Run the tests, then the server

```bash
cd backend
mvn test              # unit tests, no database needed
mvn spring-boot:run   # starts on http://localhost:8080
```

Run these from inside the `backend` folder, so the server finds the `config/` folder. (If you start the app from an IDE, set the working directory to `backend`.)

On the first start, Flyway creates all tables and the admin account from `ADMIN_EMAIL`. If startup fails, read the **first** error in the log. The most common causes are in "Troubleshooting" below.

Check that it is alive: open `http://localhost:8080/actuator/health`. You should see `{"status":"UP"}`.

## Step 4: Understand the two logins

| | Who | How | Endpoint |
|---|---|---|---|
| User site | Everyone | Sign in with Google | `POST /auth/google` |
| Admin site | Staff | Email and password | `POST /auth/admin/login` |

Google users are always `USER`. Nobody becomes an admin through Google. Admin accounts exist only because the server created them from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Details are in [security.md](security.md).

## Step 5: Log in as the admin

```bash
curl -X POST http://localhost:8080/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "your-admin-password"}'
```

The answer contains `accessToken`. Use it as your token:

```bash
export TOKEN="paste-the-accessToken-here"
curl -X POST http://localhost:8080/graphql \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"query": "{ me { id email role } }"}'
```

You should see your id, your email and `"role": "ADMIN"`.

## Step 6: Add a scheme and a PDF, then ask a question

1. **Create a scheme** (GraphQL, as admin):

   ```graphql
   mutation {
     createScheme(input: {
       name: "PM-KISAN"
       category: "Agriculture"
       sourceUrl: "https://pmkisan.gov.in"
     }) { id name }
   }
   ```

   Copy the returned `id`.

2. **Upload an official PDF** for it (this one is a normal REST upload, see [api-reference.md](api-reference.md)):

   ```bash
   curl -X POST "http://localhost:8080/api/schemes/<SCHEME_ID>/documents" \
     -H "Authorization: Bearer $TOKEN" -F "file=@pm-kisan-guidelines.pdf"
   ```

   The answer is `202 Accepted` with a `documentId`. The PDF is processed in the background.

3. **Wait for READY.** Run this query until `status` is `READY` (a few seconds for a small PDF):

   ```graphql
   { documents(schemeId: "<SCHEME_ID>") { fileName status pageCount chunkCount errorMessage } }
   ```

4. **Ask a question:**

   ```graphql
   mutation {
     askQuestion(input: { question: "Who is eligible for PM-KISAN?" }) {
       answered
       text
       sources { schemeName fileName page excerpt }
     }
   }
   ```

   You get the answer and the exact page it came from.

### Using the browser playground

With `GRAPHIQL_ENABLED=true`, open `http://localhost:8080/graphiql`. Open the **Headers** tab and add:

```json
{ "Authorization": "Bearer YOUR_TOKEN_HERE" }
```

Tokens expire after 60 minutes. When you get an "Unauthorized" error, log in again.

## Step 7: Build the two sites

Follow [frontend-integration.md](frontend-integration.md): Apollo Client setup, the Google button for the user site, the login form for the admin site.

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| Server stops at start with `Could not resolve placeholder 'DATABASE_URL'` (or `JWT_SECRET`, `GOOGLE_CLIENT_ID`) | `config/application-local.properties` is missing that value, or you started the app from the wrong folder. Run from `backend/`. |
| `Binding to target ... AppProperties failed` | A setting under `app:` is missing or invalid. The message names it. A `JWT_SECRET` shorter than 32 characters is the usual cause. |
| `Connection refused` to the database | The container is not running. `docker compose up -d`, then `docker compose ps`. |
| `extension "vector" is not available` | Your PostgreSQL does not have pgvector. Use the Docker setup in step 1, or install pgvector. |
| `ADMIN_PASSWORD must have at least 12 characters` | Choose a longer admin password. |
| Admin login returns 401 | Wrong email or password. If you changed `ADMIN_PASSWORD` after the first start, the old password still applies (see [security.md](security.md#changing-an-admin-password)). |
| Admin login returns 429 | 5 wrong passwords in a row. Wait 15 minutes. |
| `/auth/google` returns 401 | The token is for a different Client ID than `GOOGLE_CLIENT_ID`, it expired, or the Google email is not verified. |
| `/auth/google` returns 503 | The server could not download Google's public keys. Check its internet access. |
| Every GraphQL request returns 401 | The token expired, is missing `Bearer `, or the server was restarted with a different `JWT_SECRET`. Log in again. |
| Browser shows a CORS error | The site's address is not in `CORS_ALLOWED_ORIGINS` (match the exact scheme, host and port). |
| `createScheme` says FORBIDDEN | You logged in with Google (a normal user). Admin actions need the admin login. |
| Document status is `FAILED` with "No readable text" | The PDF is a scanned image. Use a PDF with selectable text. |
| Questions always answer "I could not find this" | The document is not `READY`, or `app.rag.min-similarity` is too strict. See [rag-implementation.md](rag-implementation.md#tuning). |
| `different vector dimensions` error | You changed the embedding model. The vector size must match. See [database.md](database.md#changing-the-embedding-model). |

## Run with Docker

```bash
cd backend
docker build -t schemesathi-backend .
docker run --env-file my-secrets.env -p 8080:8080 -e SPRING_PROFILES_ACTIVE=prod schemesathi-backend
```

`my-secrets.env` holds the same names as the local file (`DATABASE_URL`, `JWT_SECRET`, `GOOGLE_CLIENT_ID`, ...). In production use a managed PostgreSQL with pgvector, set `GRAPHIQL_ENABLED=false`, and set `CORS_ALLOWED_ORIGINS` to your real site addresses.
