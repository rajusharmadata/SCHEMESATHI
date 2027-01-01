/**
 * The login token lives only in memory: safest against script injection (XSS).
 * The price: a page refresh logs the admin out.
 */
let accessToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

/** The auth provider registers itself here, so the API layer can say "log in again" without importing React code. */
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};
export const notifyUnauthorized = () => onUnauthorized?.();
