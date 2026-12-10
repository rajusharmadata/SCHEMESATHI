# Security

## Two logins, one kind of token

| | User site | Admin site |
|---|---|---|
| Who | Citizens | Staff |
| How they prove who they are | **Sign in with Google** | **Email and password** |
| Endpoint | `POST /auth/google` | `POST /auth/admin/login` |
| Resulting role | `USER` (always) | `ADMIN` |

Both endpoints end the same way: the server answers with its **own** signed token (a JWT). The frontend sends it as `Authorization: Bearer <token>` on every later request. From that point the server does not care how the person logged in; it only reads the token.

```
 Browser                          Our server                           Google
    │  POST /auth/google {idToken}     │                                   │
    │ ───────────────────────────────▶ │  checks signature with Google's   │
    │                                  │  public keys (cached) ──────────▶ │
    │                                  │  checks: issuer, our Client ID,   │
    │                                  │  not expired, email verified      │
    │                                  │  finds or creates the user (DB)   │
    │  { accessToken, expiresAt, user }│  signs OUR token                  │
    │ ◀─────────────────────────────── │                                   │
    │  POST /graphql  Bearer <token>   │  checks signature, issuer, expiry │
    │ ───────────────────────────────▶ │  reads user id + role from token  │
```

### Google login (users)

The browser gets a Google **ID token** from the "Sign in with Google" button and sends it to `/auth/google`. `GoogleIdTokenVerifier` accepts it only when **all** of these are true:

| Check | Why |
|---|---|
| The signature matches one of Google's public keys | Nobody can forge a Google token |
| The issuer is Google | The token is from Google, not from somewhere else |
| The audience is **our** Client ID | A token Google made for another app cannot be used here |
| It has not expired | Old tokens are useless |
| `email_verified` is true | We never trust an email Google has not confirmed |

The first login creates a row in the `users` table (role `USER`, plus Google's permanent id for the person). Later logins find that row by the Google id, not by the email, because people can change their email but not their Google id. The server needs **no Google secret**, only the public Client ID.

A Google login can **never** become an admin: if the Google email matches an admin account's email, the login is refused.

### Admin login

Admins use email and password, and their accounts are created only by the server:

- **First admin.** At startup, `AdminBootstrap` creates the admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD` if that email does not exist yet. The password must have at least 12 characters. Nothing is hard-coded in the code. An existing account is never changed on restart.
- **Passwords are hashed with BCrypt** (cost 12). The password itself is never stored or logged.
- **Same answer for "unknown email" and "wrong password"** (`401 Invalid email or password.`), so an attacker cannot find out which emails are admins. For an unknown email the server still does the same slow hashing work, so the response time gives nothing away either.
- **Lock after 5 wrong passwords in a row**: the account is locked for 15 minutes (`429`). A correct login resets the counter. This makes password guessing impractical.

### Changing an admin password

There is no "change password" screen yet (see the roadmap). Until then, create a BCrypt hash and update the row. With `htpasswd` (package `apache2-utils`):

```bash
htpasswd -bnBC 12 "" 'the-new-password' | tr -d ':\n' | sed 's/^\$2y/\$2a/'
```

```sql
UPDATE users SET password_hash = '<the hash>', failed_login_attempts = 0, locked_until = NULL
WHERE email = 'admin@example.com' AND role = 'ADMIN';
```

Changing `ADMIN_PASSWORD` in the settings does **not** change an existing admin's password. That is intentional.

### The token

| Part | Value |
|---|---|
| Signature | HS256 with `JWT_SECRET` (at least 32 characters, checked at startup) |
| `sub` | The user's id (a UUID from our `users` table) |
| `email`, `role` | Copied from the user row when the token is issued |
| `iss` | `schemesathi-backend`. The server rejects tokens with another issuer |
| `exp` | 60 minutes after login (`JWT_ACCESS_TOKEN_TTL`) |

Because the token is **signed**, the role inside it cannot be changed by the browser. There is a unit test that forged tokens are rejected, and one that an unknown or missing role never gives admin rights.

Consequence of a stateless token: if you change someone's role in the database, it takes effect at their **next login** (at most 60 minutes). Keep `JWT_SECRET` secret: whoever has it can create admin tokens. Changing it logs everybody out.

## Deny by default

Every request must carry a valid token, **except** these (see `SecurityConfig`):

| Open | Why |
|---|---|
| `POST /auth/google`, `POST /auth/admin/login` | You cannot have a token before you log in |
| `GET /actuator/health` | Hosting platforms need it |
| `/graphiql` (only exists when `GRAPHIQL_ENABLED=true`) | The playground page itself; its queries still need a token |

That is why login is REST and not a GraphQL mutation: if login were GraphQL, the whole `/graphql` address would have to be opened and every resolver would need its own check. One forgotten annotation would become a hole. Now `/graphql` is locked for everyone who is not logged in, with no exceptions to remember.

## Roles

| Role | Can do |
|---|---|
| **USER** (everyone logged in) | Ask questions, check eligibility, read schemes, bookmark schemes, manage their own conversations |
| **ADMIN** | Everything a user can, plus create and delete schemes, upload and delete documents, read the unanswered questions |

`AppJwtConverter` gives everyone `ROLE_USER`, and also `ROLE_ADMIN` when the token's `role` is `ADMIN`. Admin methods are marked in the code with `@PreAuthorize("hasRole('ADMIN')")`. A non-admin who calls them gets a `FORBIDDEN` error.

## Who can see what

| Data | Rule |
|---|---|
| Schemes | Any logged-in user can read them |
| Conversations and messages | Only the owner. The code always looks up `id AND user_id` together, so another user's conversation id returns "not found", never someone else's data |
| Bookmarks | Only the owner, because they are always queried by the caller's user id |
| Documents and unanswered questions | Admins only |

## Other protections

| Protection | Where |
|---|---|
| **No sessions, no cookies** | The server is stateless (`SessionCreationPolicy.STATELESS`), so CSRF attacks do not apply. That is why CSRF protection is switched off |
| **CORS** | Only the origins listed in `CORS_ALLOWED_ORIGINS` (user site, admin site) may call the API from a browser |
| **Database rules** | The `users` table has `CHECK` rules: a user has a Google id and no password, an admin has a password and no Google id, emails are lower case and unique |
| **Secrets** | Only in environment variables or the local `config/application-local.properties` file, which is git-ignored |
| **Safe errors** | Unexpected errors become a generic `INTERNAL_ERROR`. Stack traces and SQL never reach the client |
| **Upload checks** | Admin only, real PDF signature check, 20 MB limit, file name cleaned of folder parts |
| **Input limits** | Question 500 characters, scheme name 200, eligibility text 100, page size at most 50, admin password at most 72 |
| **GraphiQL playground** | Off unless `GRAPHIQL_ENABLED=true`. Keep it off in production |
| **Prompt injection** | The AI is told to treat document text as data, and only admins can upload documents. See [rag-implementation.md](rag-implementation.md#safety-details-worth-knowing) |

## Not covered yet

- **Refresh tokens and logout.** A token lives 60 minutes and cannot be revoked before that. Planned in [decisions-and-roadmap.md](decisions-and-roadmap.md).
- **Rate limiting.** The admin lock protects one account, but nothing limits requests per IP address. A logged-in user could also send many questions, and each one costs a little money.
- **Change-password screen** and **admin management screen** (see above).
- **Audit log** of admin actions.
- **Account deletion** for users (the database already cascades: deleting a `users` row removes that person's conversations and bookmarks).
