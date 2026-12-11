"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AppHeader } from "@/components/AppHeader";
import { SiteFooter } from "@/components/PublicShell";
import { useStore } from "@/lib/store";

// Client-side guard for the demo. In production this moves to middleware with the Supabase session.
const NEEDS_PLAN = ["/dashboard", "/analyze", "/journal", "/calculator", "/history"];

export default function AppLayout({ children }: { children: ReactNode }) {
  const store = useStore();
  const router = useRouter();
  const pathname = usePathname();

  const needsPlan = NEEDS_PLAN.some((p) => pathname.startsWith(p));
  const hasPlan = store.subscription?.status === "active";
  const redirect = !store.ready
    ? null
    : !store.session || !store.user
      ? "/login"
      : !store.emailVerified
        ? "/verify-email"
        : needsPlan && !hasPlan
          ? "/subscribe"
          : null;

  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);

  if (!store.ready || redirect) return null;

  return (
    <>
      <a href="#main" className="ww-skip ww-button ww-button--primary label">
        Skip to content
      </a>
      <AppHeader />
      <main id="main" className="ww-container ww-main">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
