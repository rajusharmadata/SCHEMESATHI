import { FileQuestion, LayoutGrid, type LucideIcon } from "lucide-react";

export const NAV_ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/schemes", label: "Schemes and documents", icon: LayoutGrid },
  { href: "/unanswered", label: "Unanswered questions", icon: FileQuestion },
];
