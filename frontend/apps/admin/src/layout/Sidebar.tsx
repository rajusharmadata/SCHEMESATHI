import { useAuth } from "@shared/auth/AuthContext";
import { SidebarFrame, SidebarHeader, SidebarNav, SidebarNavItem, SidebarUser } from "@shared/layout/SidebarParts";
import { FileQuestion, LayoutGrid } from "lucide-react";

export function Sidebar({ onClose }: { onClose: () => void }) {
  const { user, signOut } = useAuth();

  return (
    <SidebarFrame>
      <SidebarHeader name="Admin" onClose={onClose} />
      <SidebarNav>
        <SidebarNavItem to="/schemes" icon={<LayoutGrid size={18} />}>
          Schemes and documents
        </SidebarNavItem>
        <SidebarNavItem to="/unanswered" icon={<FileQuestion size={18} />}>
          Unanswered questions
        </SidebarNavItem>
      </SidebarNav>
      <div style={{ flex: 1 }} />
      <SidebarUser email={user?.email ?? ""} onLogout={signOut} />
    </SidebarFrame>
  );
}
