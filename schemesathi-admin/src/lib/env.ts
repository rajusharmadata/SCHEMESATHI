/** Settings from .env.local, read in one place. Only NEXT_PUBLIC_ values reach the browser. */
export const env = {
  apiUrl: (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/+$/, ""),
};
