import { postJson } from "@shared/api/rest";
import type { AuthSession } from "./types";

/** User site: trade the Google ID token for our own access token. */
export function loginWithGoogle(idToken: string): Promise<AuthSession> {
  return postJson<AuthSession>("/auth/google", { idToken });
}

/** Admin site: email and password. */
export function loginAsAdmin(email: string, password: string): Promise<AuthSession> {
  return postJson<AuthSession>("/auth/admin/login", { email, password });
}
