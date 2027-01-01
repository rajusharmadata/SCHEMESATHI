import { postJson } from "@/lib/api/rest";
import type { AuthSession } from "./types";

/** Admin site: email and password. */
export function loginAsAdmin(email: string, password: string): Promise<AuthSession> {
  return postJson<AuthSession>("/auth/admin/login", { email, password });
}
