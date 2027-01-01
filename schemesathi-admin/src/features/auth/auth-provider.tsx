"use client";

import { useApolloClient } from "@apollo/client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { setAccessToken, setUnauthorizedHandler } from "@/lib/api/token";
import type { AuthSession, AuthUser } from "./types";

interface AuthState {
  user: AuthUser | null;
  /** Call with the answer of a successful login. */
  signIn: (session: AuthSession) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

const MAX_TIMER_MS = 2 ** 31 - 1;

function expiryTime(expiresAt: AuthSession["expiresAt"]): number | null {
  if (expiresAt === undefined) return null;
  const time = typeof expiresAt === "number" ? (expiresAt < 1e12 ? expiresAt * 1000 : expiresAt) : Date.parse(expiresAt);
  return Number.isNaN(time) ? null : time;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const apollo = useApolloClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);

  const signOut = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setExpiresAt(null);
    void apollo.clearStore(); // never keep one person's data for the next person
  }, [apollo]);

  const signIn = useCallback((session: AuthSession) => {
    setAccessToken(session.accessToken);
    setExpiresAt(expiryTime(session.expiresAt));
    setUser(session.user);
  }, []);

  // The API layer calls this when the server says "401": same result as pressing Log out.
  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  // When the token runs out, go back to the login page instead of failing on the next click.
  useEffect(() => {
    if (expiresAt === null) return;
    const timer = setTimeout(signOut, Math.min(Math.max(expiresAt - Date.now(), 0), MAX_TIMER_MS));
    return () => clearTimeout(timer);
  }, [expiresAt, signOut]);

  const value = useMemo(() => ({ user, signIn, signOut }), [user, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
