import { errorMessage } from "@shared/api/errors";
import { BrandMark } from "@shared/components/ui/BrandMark";
import { Button } from "@shared/components/ui/Button";
import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { Field } from "@shared/components/ui/Field";
import { loginAsAdmin } from "@shared/auth/authApi";
import { useAuth } from "@shared/auth/AuthContext";
import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import "./LoginPage.css";

export function LoginPage() {
  const { user, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user?.role === "ADMIN") return <Navigate to="/schemes" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const session = await loginAsAdmin(email.trim(), password);
      if (session.user.role !== "ADMIN") {
        setError("This account is not an admin.");
        return;
      }
      signIn(session); // 401 = wrong email or password, 429 = locked for 15 minutes: the server's message says which
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-login">
      <form className="admin-login__card" onSubmit={handleSubmit}>
        <div className="admin-login__brand">
          <BrandMark size={40} />
          <div>
            <h1 className="admin-login__title">SchemeSathi Admin</h1>
            <p className="admin-login__subtitle">Log in to manage schemes and documents.</p>
          </div>
        </div>

        <Field label="Email">
          <input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>

        {error && <ErrorNotice message={error} />}
        <Button type="submit" variant="primary" loading={busy}>
          Log in
        </Button>
        <p className="admin-login__note">For your safety, you are logged out when you close or refresh the page.</p>
      </form>
    </main>
  );
}
