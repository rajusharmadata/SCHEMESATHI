import { errorMessage } from "@shared/api/errors";
import { IconButton } from "@shared/components/ui/IconButton";
import { Trash2 } from "lucide-react";
import { NavLink, useMatch, useNavigate } from "react-router-dom";
import { useChatSessions, useDeleteChatSession } from "../api";
import "./SessionList.css";

/** "Recent chats" in the sidebar. */
export function SessionList() {
  const { data, loading, error } = useChatSessions();
  const { remove, isPending } = useDeleteChatSession();
  const navigate = useNavigate();
  const openSession = useMatch("/chat/:sessionId");

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this conversation? This cannot be undone.")) return;
    try {
      await remove(id);
      if (openSession?.params.sessionId === id) navigate("/chat");
    } catch (caught) {
      window.alert(errorMessage(caught));
    }
  }

  if (!data && loading) return null;
  if (!data) return <p className="session-list__note">{error ? "Could not load your chats." : ""}</p>;
  if (data.chatSessions.length === 0) return <p className="session-list__note">Your conversations will appear here.</p>;

  return (
    <ul className="session-list">
      {data.chatSessions.map((session) => (
        <li key={session.id} className="session-list__item">
          <NavLink to={`/chat/${session.id}`} className="session-list__link">
            {session.title}
          </NavLink>
          <IconButton
            label="Delete conversation"
            className="session-list__delete"
            disabled={isPending}
            onClick={() => void handleDelete(session.id)}
          >
            <Trash2 size={16} />
          </IconButton>
        </li>
      ))}
    </ul>
  );
}
