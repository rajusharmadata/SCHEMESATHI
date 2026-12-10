import type { ReactNode } from "react";
import { Spinner } from "./Spinner";
import "./FullScreenMessage.css";

/** Used while the app starts, and when something blocks the whole app (for example missing settings). */
export function FullScreenMessage({ title, children, loading }: { title?: string; children?: ReactNode; loading?: boolean }) {
  return (
    <div className="fullscreen-message">
      {loading && <Spinner size={28} />}
      {title && <h1 className="fullscreen-message__title">{title}</h1>}
      {children && <div className="fullscreen-message__body">{children}</div>}
    </div>
  );
}
