import type { Scheme } from "@shared/schemes/types";
import { SchemeCard } from "./SchemeCard";
import "./SchemeGrid.css";

export function SchemeGrid({ schemes, savedIds }: { schemes: Scheme[]; savedIds: Set<string> }) {
  return (
    <div className="scheme-grid">
      {schemes.map((scheme) => (
        <SchemeCard key={scheme.id} scheme={scheme} saved={savedIds.has(scheme.id)} />
      ))}
    </div>
  );
}
