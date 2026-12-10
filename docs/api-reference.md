# API reference

The API is **GraphQL**. There are two kinds of REST request: **login** (so `/graphql` stays locked for everyone who is not logged in) and **uploading a PDF** (GraphQL has no standard way to upload files). Any GraphQL client works, for example **Apollo Client**; see [frontend-integration.md](frontend-integration.md).

The exact, machine-readable definition of the API is in `backend/src/main/resources/graphql/*.graphqls`. When this document and those files disagree, the files are right. With `GRAPHIQL_ENABLED=true` you can browse the same definition inside the playground at `/graphiql` (the "Docs" panel).

## Basics

| | |
|---|---|
| GraphQL address | `POST /graphql` |
| Login addresses | `POST /auth/google` (users), `POST /auth/admin/login` (admins) |
| Upload address | `POST /api/schemes/{schemeId}/documents` |
| Login token | Every request except login needs `Authorization: Bearer <accessToken>`. See [security.md](security.md) |
| Dates | ISO-8601 text, for example `2026-12-06T10:15:30Z` |
| IDs | UUID text, for example `3f2b8c1e-...` |
| First page number | `0` |

## Login (REST)

Both endpoints answer with the same shape. Send **no** `Authorization` header to them.

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
  "tokenType": "Bearer",
  "expiresAt": "2026-12-10T11:15:30Z",
  "user": { "id": "8a1f...", "email": "you@example.com", "role": "USER" }
}
```

### `POST /auth/google` (user site)

```bash
curl -X POST http://localhost:8080/auth/google \
  -H "Content-Type: application/json" \
  -d '{"idToken": "<the credential Google gave the browser>"}'
```

The first login creates the account with role `USER`. How to get the `idToken` is in [frontend-integration.md](frontend-integration.md#3-user-site-sign-in-with-google).

| HTTP status | Meaning |
|---|---|
| `200` | Logged in |
| `400` | `idToken` is missing or too long |
| `401` | Not a valid Google token for this app, expired, or the email is not verified |
| `403` | The email belongs to an admin account, so Google login is refused |
| `503` | The server could not reach Google to check the token. Try again |

### `POST /auth/admin/login` (admin site)

```bash
curl -X POST http://localhost:8080/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "your-admin-password"}'
```

| HTTP status | Meaning |
|---|---|
| `200` | Logged in. `user.role` is `ADMIN` |
| `400` | Email or password missing, or the password is longer than 72 characters |
| `401` | Wrong email or password (the same answer for both, on purpose) |
| `429` | Locked for 15 minutes after 5 wrong passwords in a row |

Errors use the standard "problem details" format: `{ "status": 401, "detail": "Invalid email or password." }`.

### Who can call what

| Symbol | Meaning |
|---|---|
| 👤 | Any logged-in user (Google users and admins) |
| 🛡️ | Admin only |

Calls that work on conversations or bookmarks only ever see **the caller's own** data.

### A request with curl

```bash
curl -X POST http://localhost:8080/graphql \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query": "{ schemes { items { id name } } }"}'
```

To pass values safely, use variables instead of building the text by hand:

```bash
-d '{"query": "query($id: ID!) { scheme(id: $id) { name } }", "variables": {"id": "3f2b8c1e-..."}}'
```

## Queries (reading data)

### `me` 👤

Who am I? Read from the login token. Useful to check that your token works.

```graphql
{ me { id email role } }
```
```json
{ "data": { "me": { "id": "8a1f...", "email": "you@example.com", "role": "USER" } } }
```

### `schemes` 👤

A page of schemes, sorted by name, with optional filters.

| Argument | Type | Default | Meaning |
|---|---|---|---|
| `filter.category` | String | none | Exact category, not case sensitive |
| `filter.state` | String | none | Schemes of this state **plus national schemes** (those with no state) |
| `filter.search` | String | none | Text found in the name or the description |
| `page` | Int | `0` | First page is 0 |
| `size` | Int | `20` | Between 1 and 50. Larger values are reduced to 50 |

```graphql
{
  schemes(filter: { state: "Uttar Pradesh", search: "farmer" }, page: 0, size: 10) {
    items { id name category state sourceUrl createdAt }
    totalItems page size totalPages
  }
}
```

### `scheme(id)` 👤

One scheme. Returns a `NOT_FOUND` error if the id does not exist.

```graphql
{ scheme(id: "3f2b8c1e-...") { id name category state description sourceUrl } }
```

### `savedSchemes` 👤

The caller's bookmarked schemes, newest bookmark first.

```graphql
{ savedSchemes { id name category } }
```

### `chatSessions` 👤

The caller's conversations, most recently active first.

```graphql
{ chatSessions { id title createdAt updatedAt } }
```

### `chatMessages(sessionId)` 👤

All messages of one conversation, oldest first. `NOT_FOUND` if the conversation is not the caller's.

```graphql
{
  chatMessages(sessionId: "5c9d...") {
    id role content createdAt
    sources { schemeName fileName page excerpt }
  }
}
```

### `documents(schemeId)` 🛡️

The uploaded PDFs of a scheme, newest first. Use it to watch the processing status.

```graphql
{ documents(schemeId: "3f2b...") { id fileName status pageCount chunkCount errorMessage createdAt } }
```

| `status` | Meaning |
|---|---|
| `PROCESSING` | Being read and indexed. Ask again in a few seconds |
| `READY` | Searchable. The assistant can answer from it |
| `FAILED` | Read `errorMessage` |

### `unansweredQuestions(page, size)` 🛡️

Questions the assistant could not answer, newest first. `size` is limited to 100. Use it to decide which documents to upload next.

```graphql
{ unansweredQuestions(page: 0, size: 20) { id question createdAt } }
```

## Mutations (changing data)

### `askQuestion(input)` 👤

Asks a question. This is the main feature.

| Input field | Type | Meaning |
|---|---|---|
| `question` | String! | Required, not empty, at most 500 characters |
| `sessionId` | ID | Leave out to start a new conversation. Pass the previous answer's `sessionId` to continue one |

```graphql
mutation {
  askQuestion(input: { question: "Who is eligible for PM-KISAN?" }) {
    sessionId
    answered
    text
    sources { schemeName fileName page excerpt }
  }
}
```
```json
{
  "data": { "askQuestion": {
    "sessionId": "5c9d...",
    "answered": true,
    "text": "Small and marginal farmer families with cultivable land are eligible [1].",
    "sources": [ { "schemeName": "PM-KISAN", "fileName": "guidelines.pdf", "page": 3, "excerpt": "..." } ]
  } }
}
```

When the documents do not contain the answer, `answered` is `false`, `sources` is empty, and `text` is a polite English and Hindi message pointing to the official website and the nearest Common Service Centre.

Each question is treated on its own (earlier messages are saved for display but are not sent to the AI). See [rag-implementation.md](rag-implementation.md#known-limits).

### `checkEligibility(input)` 👤

Turns the form into a question and answers it from the documents, exactly like `askQuestion`. Always starts a new conversation.

| Input field | Type | Rules |
|---|---|---|
| `age` | Int! | 0 to 120 |
| `annualIncome` | Int! | Rupees per year, not negative |
| `state` | String! | Not empty, at most 100 characters |
| `occupation` | String! | Not empty, at most 100 characters |

```graphql
mutation {
  checkEligibility(input: { age: 42, annualIncome: 150000, state: "Uttar Pradesh", occupation: "farmer" }) {
    answered text sources { schemeName page }
  }
}
```

### `deleteChatSession(id)` 👤

Deletes one of the caller's conversations and its messages. Returns `true`. `NOT_FOUND` if it is not the caller's.

### `saveScheme(schemeId)` 👤

Bookmarks a scheme and returns it. Safe to call twice.

### `unsaveScheme(schemeId)` 👤

Removes a bookmark. Returns `true` if a bookmark was removed, `false` if there was none.

### `createScheme(input)` 🛡️

| Input field | Type | Rules |
|---|---|---|
| `name` | String! | Required, at most 200 characters |
| `category` | String | For example "Agriculture" |
| `state` | String | Leave empty for a national scheme |
| `description` | String | Free text |
| `sourceUrl` | String | Link to the official page |

```graphql
mutation {
  createScheme(input: { name: "PM-KISAN", category: "Agriculture", sourceUrl: "https://pmkisan.gov.in" }) { id name }
}
```

### `deleteScheme(id)` 🛡️

Deletes the scheme, its document records, its bookmarks **and all its searchable chunks**. Returns `true`.

### `deleteDocument(id)` 🛡️

Deletes one PDF's record and its searchable chunks. Returns `true`. The scheme stays.

## Upload a PDF (REST) 🛡️

```
POST /api/schemes/{schemeId}/documents
Content-Type: multipart/form-data
field "file": the PDF
```

```bash
curl -X POST "http://localhost:8080/api/schemes/$SCHEME_ID/documents" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@pm-kisan-guidelines.pdf"
```

**Response `202 Accepted`**: the file was received and is being processed in the background.

```json
{ "documentId": "9e41...", "fileName": "pm-kisan-guidelines.pdf", "status": "PROCESSING" }
```

Then poll the `documents(schemeId)` query until `status` is `READY` or `FAILED`.

| HTTP status | Meaning |
|---|---|
| `202` | Accepted |
| `400` | Not a PDF, empty file, or the PDF could not be read |
| `401` | Missing, invalid or expired token |
| `403` | Logged in, but not an admin |
| `404` | The scheme does not exist |
| `413` | The file is larger than 20 MB |

Errors from this endpoint use the standard "problem details" format: `{ "status": 400, "detail": "Only PDF files are accepted." }`.

## Errors

GraphQL always answers with HTTP `200` when the request reached GraphQL. Failures are listed under `errors`, and the kind of failure is in `extensions.classification`:

```json
{
  "errors": [ {
    "message": "Scheme not found.",
    "path": ["scheme"],
    "extensions": { "classification": "NOT_FOUND" }
  } ],
  "data": { "scheme": null }
}
```

| `classification` | When | What the client should do |
|---|---|---|
| `BAD_REQUEST` | Invalid input (empty question, bad age, wrong id format) | Show the `message` to the user |
| `NOT_FOUND` | The thing does not exist, or belongs to someone else | Show "not found" |
| `FORBIDDEN` | Logged in, but not allowed (an admin-only call) | Show "no permission" |
| `UNAUTHORIZED` | Not logged in | Send the user to the login screen |
| `INTERNAL_ERROR` | The AI service failed, or an unexpected error | Show the message if it is friendly, otherwise "try again" |

A request with a **missing or invalid token** never reaches GraphQL. The server answers with **HTTP 401** instead. In Apollo Client this arrives as `networkError.statusCode === 401`, not as a GraphQL error, so handle both in your error link (see [frontend-integration.md](frontend-integration.md#2-apollo-client-setup-identical-in-both-apps)). Treat it as "log in again": the token expired, which happens 60 minutes after login.
