# Database

The database is **PostgreSQL with the pgvector extension**. The tables are created by the Flyway files in `backend/src/main/resources/db/migration/`: `V1__init.sql` (schemes, documents, chat, vectors) and `V2__users.sql` (login accounts).

## The tables

```
users ─┬─< chat_sessions ──< chat_messages    a user owns many conversations, each with many messages
       ├─< saved_schemes                      a user bookmarks many schemes
       ├─< unanswered_questions               questions a user asked that we could not answer
       └─< scheme_documents (uploaded_by)     an admin uploads many PDFs
schemes ─┬─< scheme_documents                 one scheme has many uploaded PDFs
         └─< saved_schemes

document_chunks                        the searchable pieces of all PDFs (managed by Spring AI)
unanswered_questions                   questions we could not answer
```

### `users`: who can log in
| Column | Notes |
|---|---|
| `id` | UUID, primary key. It is the `sub` of the login token and the `user_id` used by the other tables |
| `email` | Required, **unique and always lower case** (a `CHECK` enforces it) |
| `role` | `USER` or `ADMIN` |
| `google_subject` | Google's permanent id for the person. Set for `USER` accounts only. Unique |
| `password_hash` | BCrypt hash. Set for `ADMIN` accounts only. The password itself is never stored |
| `failed_login_attempts`, `locked_until` | Used to lock an admin account for 15 minutes after 5 wrong passwords |
| `created_at` | Set automatically |

A `CHECK` rule makes the two kinds of account impossible to mix up: a `USER` must have a Google id and no password, an `ADMIN` must have a password and no Google id. Even a bug in the code cannot create an admin without a password, or give a Google user a password.

**Foreign keys to `users`.** `chat_sessions`, `saved_schemes` and `unanswered_questions` delete their rows when the user is deleted (`ON DELETE CASCADE`). `scheme_documents.uploaded_by` blocks deleting an admin who still has uploads. The keys were added as `NOT VALID`: they are enforced for every new or changed row, but rows that existed before `V2` are not re-checked. If your database was created before `V2` and holds rows of an old login system, those rows stay but belong to nobody. When you are sure you do not need them, delete them, then run `ALTER TABLE <table> VALIDATE CONSTRAINT <name>;` to make the check complete. On a fresh database this does not matter.

### `schemes`
| Column | Notes |
|---|---|
| `id` | UUID, primary key |
| `name` | Required, up to 200 characters |
| `category`, `state`, `description`, `source_url` | Optional. A `NULL` state means a **national** scheme |
| `created_at` | Set automatically |

### `scheme_documents`: one row per uploaded PDF
| Column | Notes |
|---|---|
| `scheme_id` | Links to `schemes`. **Deleting a scheme deletes its documents** (`ON DELETE CASCADE`) |
| `file_name` | The name of the uploaded file |
| `status` | `PROCESSING`, `READY` or `FAILED` (enforced by a `CHECK`) |
| `page_count`, `chunk_count` | Filled in when processing finishes |
| `error_message` | Why it failed |
| `uploaded_by` | The admin's user id |

### `document_chunks`: the searchable text
| Column | Notes |
|---|---|
| `id` | UUID |
| `content` | The chunk's text |
| `metadata` | JSON labels: `schemeId`, `schemeName`, `documentId`, `fileName`, `page` |
| `embedding` | `vector(1536)`: the numbers that capture the meaning |

Spring AI reads and writes this table itself, so **the column names and types must not be changed**. There is a fast **HNSW index** on `embedding` for similarity search using cosine distance.

### `chat_sessions` and `chat_messages`
`chat_sessions` has the owner (`user_id`), a `title` (the first 60 characters of the first question) and timestamps. `chat_messages` has the `role` (`USER` or `ASSISTANT`), the `content`, and a `sources` JSON column that stores the document and page references of an answer. **Deleting a session deletes its messages.**

### `saved_schemes`
One row per bookmark. `UNIQUE (user_id, scheme_id)` makes saving the same scheme twice impossible, even if two requests arrive at the same moment.

### `unanswered_questions`
Every question the assistant could not answer, with the asking user's id. It is read by admins.

## Why there is no `profiles` table

`users` holds only what login needs. Add a `profiles` table later, when there is something to store that login does not need (for example a saved state and occupation to pre-fill the eligibility form).

## A note about Row Level Security in `V1`

`V1__init.sql` runs `ENABLE ROW LEVEL SECURITY` on its tables with no policies. That was written for a hosted database that exposes tables through its own public API. On plain PostgreSQL it changes nothing for our server, because it connects as the table owner, and the owner is not subject to it. It is harmless, so `V1` is left untouched (Flyway refuses to start if an already-applied migration is edited). The new `users` table does not use it. Your server's database user is the only way in, so protect that user's password.

## Changing the database

Never edit `V1__init.sql` after it has run anywhere. Instead:

1. Create `V2__describe_the_change.sql` in the same folder, for example `V2__add_scheme_website.sql`.
2. Write the SQL (`ALTER TABLE ...`).
3. Restart the server. Flyway runs only the files it has not run yet, in number order, and records them in the table `flyway_schema_history`.

## Changing the embedding model

The size of the vectors (**1536**) is decided by the embedding model (`text-embedding-3-small`). It appears in **two** places that must always agree:

- the `vector(1536)` column in the migration, and
- `spring.ai.vectorstore.pgvector.dimensions` in `application.properties`.

If you switch to a model with a different size:

1. Add a migration that empties the chunks and rebuilds the column and index, for example for 768 numbers:
   ```sql
   TRUNCATE document_chunks;
   DROP INDEX idx_document_chunks_embedding;
   ALTER TABLE document_chunks ALTER COLUMN embedding TYPE vector(768);
   CREATE INDEX idx_document_chunks_embedding ON document_chunks USING hnsw (embedding vector_cosine_ops);
   ```
2. Set `spring.ai.vectorstore.pgvector.dimensions=768` and the new model name in `application.properties`.
3. Re-upload every document. Old chunks cannot be reused, because vectors from different models cannot be compared.

(The HNSW index supports vectors up to 2000 numbers.)

## Connecting

Settings are `DATABASE_URL`, `DATABASE_USERNAME` and `DATABASE_PASSWORD`. Locally, `docker compose up -d` in the project root starts a matching database (see [getting-started.md](getting-started.md#step-1-start-postgresql)). The pgvector extension must exist on the server, because `V1` runs `CREATE EXTENSION vector`. In production use a managed PostgreSQL 14+ with pgvector and add `?sslmode=require` to the URL if the provider needs it. The connection pool defaults to 10 connections (`DATABASE_POOL_SIZE`).
