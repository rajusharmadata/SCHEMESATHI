import { errorMessage } from "@shared/api/errors";
import { BrandMark } from "@shared/components/ui/BrandMark";
import { ErrorNotice } from "@shared/components/ui/ErrorNotice";
import { Spinner } from "@shared/components/ui/Spinner";
import { loginWithGoogle } from "@shared/auth/authApi";
import { useAuth } from "@shared/auth/AuthContext";
import { FileText } from "lucide-react";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { GoogleLoginButton } from "./GoogleLoginButton";
import "./LoginPage.css";

export function LoginPage() {
  const { user, signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) return <Navigate to="/chat" replace />;

  async function handleCredential(idToken: string) {
    setBusy(true);
    setError(null);
    try {
      signIn(await loginWithGoogle(idToken));
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <main className="login">
      <div className="login__intro">
        <div className="login__brand">
          <BrandMark size={36} />
          <span className="login__brand-name">SchemeSathi</span>
        </div>

        <h1 className="login__title">Find the government schemes you can get.</h1>
        <p className="login__text">
          Ask in English or हिन्दी. SchemeSathi answers only from official scheme documents and shows the page each answer came from.
        </p>

        <div className="login__action">
          {busy ? <Spinner size={28} /> : <GoogleLoginButton onCredential={handleCredential} onLoadError={() => setError("Google login could not load. Check your connection and refresh the page.")} />}
        </div>
        {error && <ErrorNotice message={error} />}
        <p className="login__note">For your safety, you are logged out when you close or refresh the page.</p>
      </div>

      <figure className="login__example" aria-label="Example of an answer">
        <div className="login__example-question">I am a farmer in UP with 2 acres. What schemes can I get?</div>
        <div className="login__example-answer">
          <p>
            You may qualify for <strong>PM-KISAN</strong>. Farmer families get ₹6,000 a year, paid in three instalments to their bank account.
          </p>
          <span className="login__example-source">
            <FileText size={14} aria-hidden />
            PM-KISAN guidelines, page 4
          </span>
        </div>
        <figcaption className="login__example-caption">Example answer</figcaption>
      </figure>
    </main>
  );
}
