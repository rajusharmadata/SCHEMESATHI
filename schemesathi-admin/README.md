# SchemeSathi Admin (Next.js)

The admin site for SchemeSathi. Staff log in with email and password, manage schemes, and upload the official PDFs the chat answers from.
The citizen site is a **separate project** (`schemesathi-user`) with its own build and its own address.

Stack: Next.js (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Apollo Client (GraphQL), next-themes.

## Run it

```bash
npm install
cp .env.example .env.local     # then check NEXT_PUBLIC_API_URL
npm run dev                    # http://localhost:3001
```

The backend must list `http://localhost:3001` in `CORS_ALLOWED_ORIGINS`
(the user site will use `http://localhost:3000`, so keep both: `http://localhost:3000,http://localhost:3001`).

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3001 |
| `npm run build` | Type-checks and builds for production |
| `npm start` | Runs the production build on port 3001 |
| `npm run lint` | ESLint |

## Settings (`.env.local`)

| Name | Meaning |
|---|---|
| `NEXT_PUBLIC_API_URL` | Where the Spring Boot backend runs, for example `http://localhost:8080` |

Everything with `NEXT_PUBLIC_` ends up in the browser, so only public values belong here.

## How login works

- The form calls `POST /auth/admin/login`. 401 = wrong email or password, 429 = locked for 15 minutes. The server's message is shown as is.
- The access token is kept **in memory only**. A page refresh logs the admin out, and so does an expired token.
- Apollo adds `Authorization: Bearer <token>` to every GraphQL request. A 401 or an `UNAUTHORIZED` error signs the admin out and the guard sends them to `/login`.
- PDF upload is the one REST call after login: `POST /api/schemes/{id}/documents`.
- The guard in `app/(dashboard)/layout.tsx` only hides screens. The server checks the ADMIN role on every request.

## Folder structure

```
src/
├── app/                      Routes only (thin files that render a feature)
│   ├── layout.tsx              fonts, theme, providers
│   ├── login/page.tsx
│   └── (dashboard)/            everything behind the login
│       ├── layout.tsx            auth guard + app shell
│       ├── schemes/page.tsx
│       └── unanswered/page.tsx
├── features/                 One folder per feature: api.ts (GraphQL), components, page
│   ├── auth/                   provider, login form, REST call
│   ├── schemes/                list, search, filter, create, delete
│   ├── documents/              upload PDFs, status, delete
│   └── unanswered/             questions nobody could answer
├── components/
│   ├── ui/                     shadcn/ui components (add more with `npx shadcn@latest add <name>`)
│   ├── layout/                 sidebar, app shell, page header
│   └── common/                 theme toggle, confirm dialog, pagination, notices
├── lib/
│   ├── api/                    apollo.ts, rest.ts, token.ts, errors.ts
│   └── env.ts, format.ts, utils.ts
└── hooks/
```

Rules that keep it scalable:

1. **One folder per feature.** Pages never write GraphQL; they call hooks from the feature's `api.ts`.
2. **Colours come from `src/app/globals.css`.** Never write a colour value inside a component.
3. **Routes stay thin.** A file in `app/` only renders a feature component.

## Theme

Light, Dark and System, switched from the sun/moon button (top right, also on the login page). The choice is remembered and applied before the first paint, so there is no flash.
Saffron marks actions; green marks anything that is Ready. The font is Mukta, which draws Latin and Devanagari in the same voice.
