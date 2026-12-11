"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { ChevronRight, PanelLeft } from "lucide-react";
import { AppSidebar } from "@/components/AppSidebar";
import { useStore } from "@/lib/store";

const TITLES: Record<string, string> = {
  dashboard: "Dashboard",
  analyze: "Analyze chart",
  history: "History",
  journal: "Journal",
  calculator: "Risk calculator",
  billing: "Billing",
  settings: "Settings",
  profile: "Profile",
  admin: "Admin",
  new: "New trade",
};

/** Breadcrumbs from the path. Ids show as "Details". */
function crumbs(pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  return parts.map((p, i) => ({ href: `/${parts.slice(0, i + 1).join("/")}`, label: TITLES[p] ?? "Details" }));
}

// Client-side guard for the demo: login required, plan not required (the paywall sits on analysis).
// In production this moves to middleware with the Supabase session.
export default function AppLayout({ children }: { children: ReactNode }) {
  const store = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const redirect = !store.ready ? null : !store.session || !store.user ? "/login" : !store.emailVerified ? "/verify-email" : null;

  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (!store.ready || redirect) return <div className="ui" />;

  const trail = crumbs(pathname);

  return (
    <div className="ui">
      <div className={`ui-shell ${open ? "is-open" : ""}`}>
        <AppSidebar />
        <div className="ui-overlay" onClick={() => setOpen(false)} />
        <div className="ui-main">
          <header className="ui-topbar">
            <button type="button" className="ui-btn ui-btn--ghost ui-btn--icon ui-btn--sm ui-sidebar-trigger" onClick={() => setOpen(true)} aria-label="Open sidebar">
              <PanelLeft />
            </button>
            <span className="ui-topbar__sep ui-sidebar-trigger" />
            <nav className="ui-crumbs" aria-label="Breadcrumb">
              {trail.map((c, i) => (
                <Fragment key={c.href}>
                  {i > 0 && <ChevronRight />}
                  {i === trail.length - 1 ? (
                    <span className="ui-crumbs__current" aria-current="page">
                      {c.label}
                    </span>
                  ) : (
                    <Link href={c.href}>{c.label}</Link>
                  )}
                </Fragment>
              ))}
            </nav>
          </header>
          <main className="ui-page">{children}</main>
        </div>
      </div>
    </div>
  );
}
