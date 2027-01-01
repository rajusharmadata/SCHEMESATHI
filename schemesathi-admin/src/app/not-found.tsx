import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">This page does not exist</h1>
      <Button asChild>
        <Link href="/schemes">Go to schemes</Link>
      </Button>
    </main>
  );
}
