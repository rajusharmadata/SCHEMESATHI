import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: here("."),
  envDir: here("../.."), // both sites read the same frontend/.env.local
  publicDir: here("../../public"),
  plugins: [react()],
  resolve: {
    alias: {
      "@shared": here("../../shared"),
      "@admin": here("./src"),
    },
  },
  server: { port: 5174, strictPort: true }, // must match CORS_ALLOWED_ORIGINS in the backend
  build: { outDir: here("../../dist/admin"), emptyOutDir: true },
});
