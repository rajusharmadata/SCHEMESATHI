import { BrandMark } from "@shared/components/ui/BrandMark";
import { IconButton } from "@shared/components/ui/IconButton";
import { Menu } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Outlet, useLocation } from "react-router-dom";
import "./AppShell.css";

interface AppShellProps {
  /** The content of the left menu. It gets a function that closes the menu on phones. */
  renderSidebar: (closeMenu: () => void) => ReactNode;
  title: string;
}

/** The frame around every logged-in page: menu on the left, the page on the right. */
export function AppShell({ renderSidebar, title }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  // On a phone the menu closes after you pick something.
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="shell">
      <aside className={menuOpen ? "shell__sidebar shell__sidebar--open" : "shell__sidebar"}>{renderSidebar(() => setMenuOpen(false))}</aside>
      {menuOpen && <div className="shell__backdrop" onClick={() => setMenuOpen(false)} aria-hidden />}

      <div className="shell__main">
        <header className="shell__topbar">
          <IconButton label="Open menu" onClick={() => setMenuOpen(true)}>
            <Menu size={22} />
          </IconButton>
          <BrandMark size={26} />
          <span className="shell__topbar-name">{title}</span>
        </header>
        <main className="shell__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
