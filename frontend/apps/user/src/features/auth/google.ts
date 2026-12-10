/** Google Identity Services: the "Sign in with Google" button. Only the parts we use are typed. */
interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (config: { client_id: string; callback: (response: GoogleCredentialResponse) => void }) => void;
      renderButton: (element: HTMLElement, options: Record<string, string | number>) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

const SCRIPT_URL = "https://accounts.google.com/gsi/client";
let scriptLoading: Promise<GoogleIdentity> | null = null;

/** Loads Google's script once, and gives it back when it is ready. */
export function loadGoogle(): Promise<GoogleIdentity> {
  if (window.google) return Promise.resolve(window.google);
  scriptLoading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => (window.google ? resolve(window.google) : reject(new Error("Google script is empty")));
    script.onerror = () => {
      scriptLoading = null; // allow another try
      reject(new Error("Google script could not load"));
    };
    document.head.appendChild(script);
  });
  return scriptLoading;
}
