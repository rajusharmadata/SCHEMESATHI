import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";
import type { Role } from "./types";

/** Pages inside need a logged-in person. With `role`, they need that role too. The server enforces it as well. */
export function RequireAuth({ role }: { role?: Role }) {
  const { user } = useAuth();
  if (!user || (role && user.role !== role)) return <Navigate to="/login" replace />;
  return <Outlet />;
}
