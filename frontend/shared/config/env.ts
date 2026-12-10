/** Settings from frontend/.env.local, read in one place. */
export const env = {
  apiUrl: (import.meta.env.VITE_API_URL ?? "http://localhost:8080").replace(/\/+$/, ""),
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "",
};
