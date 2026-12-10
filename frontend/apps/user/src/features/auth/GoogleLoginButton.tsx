import { env } from "@shared/config/env";
import { useEffect, useRef } from "react";
import { loadGoogle } from "./google";

interface GoogleLoginButtonProps {
  /** Called with Google's ID token after the person chose an account. */
  onCredential: (idToken: string) => void;
  onLoadError: () => void;
}

/** Google draws this button itself. We only hand it our Client ID and wait for the token. */
export function GoogleLoginButton({ onCredential, onLoadError }: GoogleLoginButtonProps) {
  const buttonRef = useRef<HTMLDivElement>(null);
  // Keep the latest callbacks without drawing the button again.
  const callbacks = useRef({ onCredential, onLoadError });
  callbacks.current = { onCredential, onLoadError };

  useEffect(() => {
    let cancelled = false;
    loadGoogle()
      .then((google) => {
        if (cancelled || !buttonRef.current) return;
        google.accounts.id.initialize({
          client_id: env.googleClientId,
          callback: ({ credential }) => callbacks.current.onCredential(credential),
        });
        google.accounts.id.renderButton(buttonRef.current, {
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text: "continue_with",
          width: 300,
        });
      })
      .catch(() => {
        if (!cancelled) callbacks.current.onLoadError();
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return <div ref={buttonRef} className="login__google" />;
}
