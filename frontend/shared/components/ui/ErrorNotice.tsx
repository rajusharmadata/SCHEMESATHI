import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";
import "./Notice.css";

/** Says what went wrong in plain words. Optional action (for example a retry button). */
export function ErrorNotice({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="notice notice--error" role="alert">
      <AlertCircle size={18} aria-hidden />
      <span className="notice__text">{message}</span>
      {action}
    </div>
  );
}
