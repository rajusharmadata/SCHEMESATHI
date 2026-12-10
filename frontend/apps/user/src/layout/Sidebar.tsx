import { Button } from "@shared/components/ui/Button";
import { useAuth } from "@shared/auth/AuthContext";
import { SidebarFrame, SidebarHeader, SidebarNav, SidebarNavItem, SidebarUser } from "@shared/layout/SidebarParts";
import { Bookmark, ClipboardCheck, LayoutGrid, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SessionList } from "../features/chat/components/SessionList";

export function Sidebar({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  return (
    <SidebarFrame>
      <SidebarHeader name="SchemeSathi" onClose={onClose} />

      <Button variant="secondary" icon={<Plus size={18} />} className="sidebar__new" onClick={() => navigate("/chat")}>
        New chat
      </Button>

      <SidebarNav>
        <SidebarNavItem to="/schemes" icon={<LayoutGrid size={18} />}>
          Schemes
        </SidebarNavItem>
        <SidebarNavItem to="/eligibility" icon={<ClipboardCheck size={18} />}>
          Check eligibility
        </SidebarNavItem>
        <SidebarNavItem to="/saved" icon={<Bookmark size={18} />}>
          Saved
        </SidebarNavItem>
      </SidebarNav>

      <p className="sidebar__heading">Recent chats</p>
      <div className="sidebar__sessions">
        <SessionList />
      </div>

      <SidebarUser email={user?.email ?? ""} onLogout={signOut} />
    </SidebarFrame>
  );
}
