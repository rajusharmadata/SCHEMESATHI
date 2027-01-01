"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BrandMark } from "@/components/common/brand-mark";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/features/auth/auth-provider";
import { LoginForm } from "@/features/auth/login-form";

export default function LoginPage() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user?.role === "ADMIN") router.replace("/schemes");
  }, [user, router]);

  return (
    <main className="relative flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="absolute top-3 right-3">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-sm">
        <CardContent className="grid gap-6">
          <div className="flex items-center gap-4">
            <BrandMark size={44} />
            <div>
              <h1 className="text-xl font-semibold">SchemeSathi Admin</h1>
              <p className="text-sm text-muted-foreground">Log in to manage schemes and documents.</p>
            </div>
          </div>
          <LoginForm />
          <p className="text-xs text-muted-foreground">For your safety, you are logged out when you close or refresh the page.</p>
        </CardContent>
      </Card>
    </main>
  );
}
