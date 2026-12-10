import type { Scheme } from "@shared/schemes/types";
import { Button } from "@shared/components/ui/Button";
import { IconButton } from "@shared/components/ui/IconButton";
import { safeHttpUrl } from "@shared/lib/format";
import type { ChatLocationState } from "@user/features/chat/types";
import { Bookmark, ExternalLink, MessageSquare } from "lucide-react";
import { Link } from "react-router-dom";
import { useToggleSaved } from "../api";
import "./SchemeCard.css";

interface SchemeCardProps {
  scheme: Scheme;
  saved: boolean;
}

export function SchemeCard({ scheme, saved }: SchemeCardProps) {
  const savedToggle = useToggleSaved();
  const officialUrl = safeHttpUrl(scheme.sourceUrl);
  const chatState: ChatLocationState = {
    draft: `Tell me about ${scheme.name}. Who is eligible, what is the benefit and how do I apply?`,
  };

  return (
    <article className="scheme-card">
      <header className="scheme-card__header">
        <h2 className="scheme-card__name">{scheme.name}</h2>
        <IconButton
          label={saved ? "Remove from saved" : "Save scheme"}
          aria-pressed={saved}
          className={saved ? "scheme-card__save scheme-card__save--on" : "scheme-card__save"}
          disabled={savedToggle.isPending}
          onClick={() => savedToggle.toggle(scheme.id, !saved)}
        >
          <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
        </IconButton>
      </header>

      <ul className="scheme-card__tags">
        {scheme.category && <li className="scheme-card__tag">{scheme.category}</li>}
        <li className="scheme-card__tag">{scheme.state ?? "All India"}</li>
      </ul>

      {scheme.description && <p className="scheme-card__description">{scheme.description}</p>}

      <footer className="scheme-card__actions">
        <Link to="/chat" state={chatState} className="scheme-card__ask">
          <Button size="sm" variant="primary" icon={<MessageSquare size={15} />} tabIndex={-1}>
            Ask about this
          </Button>
        </Link>
        {officialUrl && (
          <a href={officialUrl} target="_blank" rel="noopener noreferrer" className="scheme-card__link">
            Official website
            <ExternalLink size={14} aria-hidden />
          </a>
        )}
      </footer>
    </article>
  );
}
