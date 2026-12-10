import { ApolloProvider } from "@apollo/client";
import { apolloClient } from "@shared/api/apollo";
import { FullScreenMessage } from "@shared/components/ui/FullScreenMessage";
import { env } from "@shared/config/env";
import "@shared/styles/base.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {env.googleClientId ? (
      <ApolloProvider client={apolloClient}>
        <App />
      </ApolloProvider>
    ) : (
      <FullScreenMessage title="Setup needed">
        <p>
          Create the file <code>frontend/.env.local</code> from <code>.env.example</code> and set <code>VITE_GOOGLE_CLIENT_ID</code>. Then restart{" "}
          <code>npm run dev:user</code>.
        </p>
      </FullScreenMessage>
    )}
  </StrictMode>,
);
