import { FileText } from "lucide-react";
import { useState } from "react";
import type { SourceReference } from "../types";
import "./SourceList.css";

/**
 * Where the answer came from. Each chip is one page of an official document;
 * opening it shows the beginning of the text that was found there.
 */
export function SourceList({ sources }: { sources: SourceReference[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  if (sources.length === 0) return null;

  const open = openIndex === null ? null : sources[openIndex];
  return (
    <div className="sources">
      <p className="sources__title">{sources.length === 1 ? "Source" : "Sources"}</p>
      <ul className="sources__chips">
        {sources.map((source, index) => (
          <li key={`${source.fileName}-${source.page}`}>
            <button
              type="button"
              className="sources__chip"
              aria-expanded={openIndex === index}
              onClick={() => setOpenIndex(openIndex === index ? null : index)}
            >
              <FileText size={14} aria-hidden />
              {source.schemeName}, page {source.page}
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <blockquote className="sources__excerpt">
          <p>{open.excerpt}</p>
          <footer>{open.fileName}</footer>
        </blockquote>
      )}
    </div>
  );
}
