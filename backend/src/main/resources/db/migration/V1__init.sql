-- SchemeSathi database, version 1.
-- Flyway runs this file once. To change the database later, add V2__something.sql. Never edit this file.

CREATE EXTENSION IF NOT EXISTS vector;

-- A government scheme. A NULL state means the scheme is national (every state).
CREATE TABLE schemes (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name        VARCHAR(200) NOT NULL,
    category    VARCHAR(100),
    state       VARCHAR(100),
    description TEXT,
    source_url  VARCHAR(500),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One uploaded PDF. Deleting a scheme deletes its documents.
CREATE TABLE scheme_documents (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheme_id     UUID NOT NULL REFERENCES schemes (id) ON DELETE CASCADE,
    file_name     VARCHAR(255) NOT NULL,
    status        VARCHAR(20) NOT NULL CHECK (status IN ('PROCESSING', 'READY', 'FAILED')),
    page_count    INTEGER NOT NULL DEFAULT 0,
    chunk_count   INTEGER NOT NULL DEFAULT 0,
    error_message VARCHAR(500),
    uploaded_by   UUID NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_scheme_documents_scheme_id ON scheme_documents (scheme_id);

-- The searchable pieces ("chunks") of every document. Spring AI reads and writes this table.
-- The column names and types must match what Spring AI's PgVectorStore expects.
CREATE TABLE document_chunks (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content   TEXT,
    metadata  JSON,
    embedding vector(1536)
);
CREATE INDEX idx_document_chunks_embedding
    ON document_chunks USING hnsw (embedding vector_cosine_ops);

CREATE TABLE chat_sessions (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL,
    title      VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_chat_sessions_user_id ON chat_sessions (user_id, updated_at DESC);

CREATE TABLE chat_messages (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES chat_sessions (id) ON DELETE CASCADE,
    role       VARCHAR(20) NOT NULL CHECK (role IN ('USER', 'ASSISTANT')),
    content    TEXT NOT NULL,
    sources    JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_chat_messages_session_id ON chat_messages (session_id, created_at);

CREATE TABLE saved_schemes (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL,
    scheme_id  UUID NOT NULL REFERENCES schemes (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, scheme_id)
);

-- Questions the assistant could not answer. Admins use this list to find missing documents.
CREATE TABLE unanswered_questions (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL,
    question   TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_unanswered_questions_created_at ON unanswered_questions (created_at DESC);

-- SECURITY: Supabase exposes every table in the "public" schema through its own public REST API.
-- Turning on Row Level Security with no policies blocks that API completely.
-- Our Spring Boot server connects as the table owner, so it is not affected.
ALTER TABLE schemes              ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheme_documents     ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks      ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages        ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_schemes        ENABLE ROW LEVEL SECURITY;
ALTER TABLE unanswered_questions ENABLE ROW LEVEL SECURITY;
