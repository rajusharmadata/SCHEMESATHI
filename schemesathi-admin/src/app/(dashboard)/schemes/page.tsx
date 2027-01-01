import type { Metadata } from "next";
import { SchemesPage } from "@/features/schemes/schemes-page";

export const metadata: Metadata = { title: "Schemes and documents" };

export default function Page() {
  return <SchemesPage />;
}
