import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

/** Says what went wrong in plain words. Optional action (for example a retry button). */
export function ErrorNotice({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span className="flex-1">{message}</span>
      {action}
    </div>
  );
}
