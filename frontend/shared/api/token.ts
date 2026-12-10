/**
 * The login token lives only in memory: safest against script injection (XSS).
 * The price: a page refresh logs the user out.
 */
let accessToken: string | null = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
