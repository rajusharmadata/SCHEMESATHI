import { ApolloClient, HttpLink, InMemoryCache, from } from "@apollo/client";
import { setContext } from "@apollo/client/link/context";
import { onError } from "@apollo/client/link/error";
import { env } from "@shared/config/env";
import { getAccessToken, setAccessToken } from "./token";

/** Adds "Authorization: Bearer <token>" to every GraphQL request. */
const authLink = setContext((_, { headers }) => {
  const token = getAccessToken();
  return { headers: { ...headers, ...(token ? { Authorization: `Bearer ${token}` } : {}) } };
});

/**
 * Two kinds of failure both mean "log in again":
 *  - HTTP 401: the token is missing or expired (the server rejects it before GraphQL runs)
 *  - a GraphQL error with classification UNAUTHORIZED
 */
const errorLink = onError(({ graphQLErrors, networkError }) => {
  const httpExpired = (networkError as { statusCode?: number } | undefined)?.statusCode === 401;
  const gqlExpired = graphQLErrors?.some((error) => error.extensions?.classification === "UNAUTHORIZED");
  if ((httpExpired || gqlExpired) && getAccessToken()) {
    setAccessToken(null);
    window.location.assign("/login");
  }
});

export const apolloClient = new ApolloClient({
  link: from([errorLink, authLink, new HttpLink({ uri: `${env.apiUrl}/graphql` })]),
  cache: new InMemoryCache(),
  defaultOptions: {
    // Always check the server first for lists, so a page never shows stale data after a change.
    watchQuery: { fetchPolicy: "cache-and-network", nextFetchPolicy: "cache-first" },
  },
});
