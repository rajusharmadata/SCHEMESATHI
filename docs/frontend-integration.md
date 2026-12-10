# Frontend integration (Apollo Client, Google login, admin login)

This guide is for the two React apps that will use this backend:

| App | Who uses it | How they log in |
|---|---|---|
| **User site** | Citizens asking questions | **Sign in with Google** |
| **Admin site** | Staff who manage schemes and PDFs | **Email and password** |

Both apps talk to the same server. Login is plain REST (`/auth/...`). Everything after login is GraphQL, called with **Apollo Client**.

> **About "Apollo GraphQL".** Apollo is a family of JavaScript tools. **Apollo Client** runs in your React apps. **Apollo Server** is a Node.js server. This backend is a Java server built with **Spring for GraphQL**, the standard GraphQL server for Spring Boot. Apollo Client talks to it without any special setup, because both follow the GraphQL-over-HTTP standard: `POST /graphql` with JSON. You do not need Apollo Server, and you cannot run it inside Java.

## 1. The login flow in one picture

```
USER SITE                                              ADMIN SITE
 1. Google button  ──▶ Google  ──▶ ID token             1. Login form (email + password)
 2. POST /auth/google  { idToken }                      2. POST /auth/admin/login { email, password }
 3. Server checks the token with Google's public keys   3. Server checks the BCrypt hash
 4. Server answers { accessToken, expiresAt, user }     4. Server answers { accessToken, expiresAt, user }
 5. Apollo Client sends "Authorization: Bearer <accessToken>" with every GraphQL request
```

The `accessToken` is **our own** signed token. It is the same kind for users and admins. Only its `role` differs (`USER` or `ADMIN`), and the server decides the role, never the browser.

## 2. Apollo Client setup (identical in both apps)

```bash
npm i @apollo/client graphql
```

This is written for **Apollo Client 3.x**. Apollo Client 4 moved some imports; the idea is the same.

```js
// src/apollo.js
import { ApolloClient, InMemoryCache, HttpLink, from } from "@apollo/client";
import { setContext } from "@apollo/client/link/context";
import { onError } from "@apollo/client/link/error";

const API_URL = import.meta.env.VITE_API_URL; // for example http://localhost:8080

// The token lives in memory (see "Where to keep the token" below).
let accessToken = null;
export const setAccessToken = (token) => { accessToken = token; };

const authLink = setContext((_, { headers }) => ({
  headers: { ...headers, ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
}));

// Two kinds of failure, both mean "log in again":
//  - HTTP 401: the token is missing or expired. The server rejects it before GraphQL runs.
//  - GraphQL error with classification UNAUTHORIZED.
const errorLink = onError(({ graphQLErrors, networkError }) => {
  const httpExpired = networkError?.statusCode === 401;
  const gqlExpired = graphQLErrors?.some((e) => e.extensions?.classification === "UNAUTHORIZED");
  if (httpExpired || gqlExpired) {
    setAccessToken(null);
    window.location.assign("/login");
  }
});

export const client = new ApolloClient({
  link: from([errorLink, authLink, new HttpLink({ uri: `${API_URL}/graphql` })]),
  cache: new InMemoryCache(),
});
```

Use it as usual:

```js
import { gql, useQuery, useMutation } from "@apollo/client";

const ME = gql`{ me { id email role } }`;
const ASK = gql`
  mutation Ask($input: AskQuestionInput!) {
    askQuestion(input: $input) { sessionId answered text sources { schemeName fileName page excerpt } }
  }
`;
```

Other errors (`BAD_REQUEST`, `NOT_FOUND`, `FORBIDDEN`, `INTERNAL_ERROR`) arrive in `error.graphQLErrors[i].extensions.classification`. See [api-reference.md](api-reference.md#errors).

## 3. User site: Sign in with Google

### One-time Google setup

1. Open **Google Cloud Console > APIs & Services > OAuth consent screen** and set up the app (name, support email). While testing, add your own Google account as a test user.
2. Go to **Credentials > Create credentials > OAuth client ID** and choose **Web application**.
3. Under **Authorized JavaScript origins** add `http://localhost:5173` (and your real site address later). You do **not** need a redirect URI for this flow.
4. Copy the **Client ID** (it ends with `.apps.googleusercontent.com`). It goes in two places: the backend setting `GOOGLE_CLIENT_ID` and the frontend setting `VITE_GOOGLE_CLIENT_ID`. The **Client secret is not needed anywhere**.

> The server only accepts Google tokens that were issued for **your** Client ID. A token created for someone else's app is rejected.

### The login button

Add Google's script to `index.html`:

```html
<script src="https://accounts.google.com/gsi/client" async defer></script>
```

```jsx
// src/GoogleLoginButton.jsx
import { useEffect, useRef } from "react";
import { setAccessToken } from "./apollo";

export default function GoogleLoginButton({ onLoggedIn }) {
  const buttonRef = useRef(null);

  useEffect(() => {
    window.google.accounts.id.initialize({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      callback: async ({ credential }) => {
        // IMPORTANT: no Authorization header here. An old or expired token would make the server answer 401.
        const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/google`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken: credential }),
        });
        if (!response.ok) return; // show an error message (the body has { detail })
        const { accessToken, user } = await response.json();
        setAccessToken(accessToken);
        onLoggedIn(user);
      },
    });
    window.google.accounts.id.renderButton(buttonRef.current, { theme: "outline", size: "large" });
  }, [onLoggedIn]);

  return <div ref={buttonRef} />;
}
```

## 4. Admin site: email and password

```js
async function adminLogin(email, password) {
  // No Authorization header here either.
  const response = await fetch(`${import.meta.env.VITE_API_URL}/auth/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.detail); // "Invalid email or password." or the lock message
  setAccessToken(body.accessToken);
  return body.user; // { id, email, role: "ADMIN" }
}
```

| HTTP status | Meaning | What to show |
|---|---|---|
| `200` | Logged in | Go to the dashboard |
| `401` | Wrong email or password (the same answer for both, on purpose) | "Invalid email or password" |
| `429` | The account is locked for 15 minutes after 5 wrong passwords in a row | Show `detail` |

Even if someone opens the admin site with a normal user's token, the server still answers `FORBIDDEN` for every admin action. The admin site hiding a button is only for looks. **The server is the one that enforces permissions.**

### Uploading a PDF from the admin site

File upload is the one REST call after login. Apollo is not involved:

```js
const form = new FormData();
form.append("file", file);
await fetch(`${API_URL}/api/schemes/${schemeId}/documents`, {
  method: "POST",
  headers: { Authorization: `Bearer ${accessToken}` }, // do NOT set Content-Type; the browser adds the boundary
  body: form,
});
```

## 5. Where to keep the token

| Option | Trade-off |
|---|---|
| **In memory** (the code above) | Safest against XSS (script injection). The user has to log in again after a page refresh. |
| `sessionStorage` | Survives a refresh, gone when the tab closes. A script injected into the page can read it. |
| `localStorage` | Same risk as above and it stays forever. Avoid for the admin site. |

Start with memory. Tokens last **60 minutes** (`JWT_ACCESS_TOKEN_TTL`). There is no refresh token yet, so after expiry the user logs in again; for Google users this is one click. Refresh tokens are on the roadmap in [decisions-and-roadmap.md](decisions-and-roadmap.md).

## 6. Local development addresses

| Thing | Address |
|---|---|
| API | `http://localhost:8080` |
| User site | `http://localhost:5173` |
| Admin site | `http://localhost:5174` |

Both site addresses are in the backend's `CORS_ALLOWED_ORIGINS`. Add your real domains there when you deploy. A browser blocks calls from any address that is not on that list.

## 7. Trying the API without a frontend

- **Admin login** works with plain `curl`. See [getting-started.md](getting-started.md#step-5-log-in-as-the-admin).
- **GraphiQL** (`http://localhost:8080/graphiql`, only when `GRAPHIQL_ENABLED=true`) lets you run queries. Open its **Headers** tab and add `{"Authorization": "Bearer <token>"}`.
- **Apollo Sandbox** also works against `http://localhost:8080/graphql` for exploring the schema. Add the same Authorization header in its Headers panel.
