import { BrandMark } from "@shared/components/ui/BrandMark";
import { IconButton } from "@shared/components/ui/IconButton";
import { LogOut, X } from "lucide-react";
import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import "./Sidebar.css";

/** The building blocks both sites use for their left menu. */

export function SidebarFrame({ children }: { children: ReactNode }) {
  return <div className="sidebar">{children}</div>;
}

export function SidebarHeader({ name, onClose }: { name: string; onClose: () => void }) {
  return (
    <div className="sidebar__top">
      <div className="sidebar__brand">
        <BrandMark size={30} />
        <span className="sidebar__brand-name">{name}</span>
      </div>
      <IconButton label="Close menu" className="sidebar__close" onClick={onClose}>
        <X size={20} />
      </IconButton>
    </div>
  );
}

export function SidebarNav({ children }: { children: ReactNode }) {
  return (
    <nav className="sidebar__nav" aria-label="Main">
      {children}
    </nav>
  );
}

export function SidebarNavItem({ to, icon, children }: { to: string; icon: ReactNode; children: ReactNode }) {
  return (
    <NavLink to={to} className="sidebar__nav-link">
      {icon}
      {children}
    </NavLink>
  );
}

export function SidebarUser({ email, onLogout }: { email: string; onLogout: () => void }) {
  return (
    <div className="sidebar__user">
      <span className="sidebar__avatar" aria-hidden>
        {email.charAt(0).toUpperCase() || "?"}
      </span>
      <span className="sidebar__email" title={email}>
        {email}
      </span>
      <IconButton label="Log out" onClick={onLogout}>
        <LogOut size={18} />
      </IconButton>
    </div>
  );
}
