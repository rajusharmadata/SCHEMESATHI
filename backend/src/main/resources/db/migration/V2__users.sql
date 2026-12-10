-- Users, version 2: our own login accounts (Google users and admins).
-- Never edit this file after it has run. To change the database, add V3__something.sql.

CREATE TABLE users (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Always stored in lower case, so one person cannot have two accounts that differ only by capital letters.
    email                 VARCHAR(320) NOT NULL UNIQUE,
    role                  VARCHAR(20)  NOT NULL CHECK (role IN ('USER', 'ADMIN')),
    -- Google's permanent id for the person ("sub" claim). Only for USER accounts.
    google_subject        VARCHAR(255) UNIQUE,
    -- BCrypt hash. Only for ADMIN accounts. The password itself is never stored.
    password_hash         VARCHAR(100),
    failed_login_attempts INTEGER      NOT NULL DEFAULT 0,
    locked_until          TIMESTAMPTZ,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT users_email_lowercase CHECK (email = lower(email)),
    -- A user signs in with Google only, an admin with a password only. The database enforces it.
    CONSTRAINT users_credentials CHECK (
        (role = 'ADMIN' AND password_hash IS NOT NULL AND google_subject IS NULL)
        OR (role = 'USER' AND google_subject IS NOT NULL AND password_hash IS NULL))
);

-- Tables that already stored a user id now point to the users table.
-- NOT VALID means: enforce the rule for new and changed rows, but do not re-check old rows.
-- This keeps the migration safe on a database that has rows written before this table existed.
ALTER TABLE chat_sessions ADD CONSTRAINT fk_chat_sessions_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE NOT VALID;
ALTER TABLE saved_schemes ADD CONSTRAINT fk_saved_schemes_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE NOT VALID;
ALTER TABLE unanswered_questions ADD CONSTRAINT fk_unanswered_questions_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE NOT VALID;
ALTER TABLE scheme_documents ADD CONSTRAINT fk_scheme_documents_uploaded_by
    FOREIGN KEY (uploaded_by) REFERENCES users (id) NOT VALID;
