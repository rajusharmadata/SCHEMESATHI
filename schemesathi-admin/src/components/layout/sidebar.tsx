"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/common/brand-mark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";

/** The left menu. `onNavigate` lets the mobile drawer close itself after a pick. */
export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const email = user?.email ?? "";

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <div className="flex items-center gap-3 px-2 pt-1">
        <BrandMark size={32} />
        <div className="leading-tight">
          <p className="font-semibold">SchemeSathi</p>
          <p className="text-xs text-muted-foreground">Admin</p>
        </div>
      </div>

      <nav aria-label="Main" className="grid gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                active ? "bg-primary/15 text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <Icon className={cn("size-[1.1rem]", active && "text-primary")} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center gap-3 rounded-lg border bg-card/60 p-2.5">
        <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold">
          {email.charAt(0).toUpperCase() || "?"}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm" title={email}>
          {email}
        </span>
        <Button variant="ghost" size="icon-sm" aria-label="Log out" onClick={signOut}>
          <LogOut />
        </Button>
      </div>
    </div>
  );
}
