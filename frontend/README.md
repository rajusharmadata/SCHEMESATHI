# SchemeSathi frontend

Two React + TypeScript sites that share one codebase. Both talk to the Spring Boot backend.

| Site | Who uses it | Login | Address (dev) | Command |
|---|---|---|---|---|
| **User site** | Citizens asking questions | Sign in with Google | http://localhost:5173 | `npm run dev:user` |
| **Admin site** | Staff managing schemes and PDFs | Email and password | http://localhost:5174 | `npm run dev:admin` |

Stack: Vite, React 19, TypeScript, **Apollo Client** (GraphQL), React Router, plain CSS with design tokens.

## Run it

```bash
cd frontend
npm install
cp .env.example .env.local      # then fill in VITE_GOOGLE_CLIENT_ID
npm run dev:user                # and, in another terminal:
npm run dev:admin
```

The backend must be running and must list both site addresses in `CORS_ALLOWED_ORIGINS`
(`http://localhost:5173,http://localhost:5174`).

`npm run build` type-checks everything and builds both sites into `dist/user` and `dist/admin`.

## Settings (`frontend/.env.local`)

| Name | Meaning |
|---|---|
| `VITE_API_URL` | Where the backend runs, for example `http://localhost:8080` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID. Same value as `GOOGLE_CLIENT_ID` in the backend. User site only. |

These values end up in the browser, so only public values belong here. See `docs/frontend-integration.md` in the backend docs for the Google Cloud setup.

## How login works

- **User site:** Google's button gives an ID token. We send it to `POST /auth/google` and get our own access token back.
- **Admin site:** the form calls `POST /auth/admin/login`. A 401 means wrong email or password, a 429 means the account is locked for 15 minutes. The server's message is shown as is.
- Both login calls are sent **without** an Authorization header.
- The access token is kept **in memory only** (safest against script injection). A page refresh logs the person out. When the token expires, the site returns to the login page by itself.
- Apollo adds `Authorization: Bearer <token>` to every GraphQL request. A 401 or an `UNAUTHORIZED` error sends the person to `/login`.
- PDF upload is the one REST call after login: `POST /api/schemes/{id}/documents`.

## Folder structure

```
frontend/
├── shared/                  Code used by both sites
│   ├── api/                   apollo.ts (client + token header), rest.ts (login, upload), token.ts, errors.ts
│   ├── auth/                  AuthContext, route guard, login API calls, types
│   ├── components/ui/         Button, Field, Spinner, Pagination, ...
│   ├── layout/                AppShell (menu + page frame) and sidebar parts
│   ├── schemes/               Scheme types, lists of states and categories, the schemes query
│   ├── hooks/ lib/ config/    small helpers and the .env reader
│   └── styles/                tokens.css (colours, type, spacing) and base.css
└── apps/
    ├── user/
    │   ├── index.html, vite.config.ts
    │   └── src/
    │       ├── main.tsx, App.tsx     start-up and routes
    │       ├── layout/               the user menu
    │       └── features/
    │           ├── auth/               Google login page
    │           ├── chat/               the main screen (components, hooks, api)
    │           ├── eligibility/        "Check what you can get" form
    │           └── schemes/            browse and saved schemes
    └── admin/
        ├── index.html, vite.config.ts
        └── src/
            ├── main.tsx, App.tsx
            ├── layout/
            └── features/
                ├── auth/               email + password login
                ├── schemes/            list, create, delete schemes
                ├── documents/          upload PDFs, see their status
                └── unanswered/         questions nobody could answer
```

Rules that keep it scalable:

1. **One folder per feature.** Each has its own `api.ts` (GraphQL documents and hooks), components, and page.
2. **Pages never write GraphQL.** They call hooks from the feature's `api.ts`.
3. **Used by both sites? Put it in `shared/`.** Used by one? Keep it in that app.
4. **Colours and sizes come from `shared/styles/tokens.css`.** Never write a colour value inside a component.
5. Import with `@shared/...`, `@user/...` or `@admin/...`.

## Design

A neutral charcoal theme built for long reading sessions: text `#ececec` on `#181818`, a darker sidebar, and two accents from the subject. **Saffron** marks actions. **Green** marks anything backed by an official document (the source chips). The type is Mukta, chosen because it draws Latin and Devanagari in the same voice, so Hindi answers look as good as English ones.

## Notes

- The backend sends each answer as one piece, so the "typing" effect on a new answer is a reading aid on the screen, not live streaming.
- The AI marks facts like `[1]` inside its text. Those numbers point into the prompt, not to the source list, so the screen hides them. The source chips under the answer are the real references.
