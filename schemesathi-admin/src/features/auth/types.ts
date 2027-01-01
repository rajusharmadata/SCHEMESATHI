export type Role = "USER" | "ADMIN";

export interface AuthUser {
  id: string;
  email: string | null;
  role: Role;
}

/** What POST /auth/admin/login answers with. */
export interface AuthSession {
  accessToken: string;
  /** When the token stops working. ISO date text or epoch seconds/milliseconds. */
  expiresAt?: string | number;
  user: AuthUser;
}
