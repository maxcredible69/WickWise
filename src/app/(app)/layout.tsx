"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { PanelLeft } from "lucide-react";
import "../../styles/shell.css";
import { Wordmark } from "@/components/labels";
import { AppSidebar } from "@/components/AppSidebar";
import { useStore } from "@/lib/store";
import { ToastProvider } from "@/components/Toast";

// Client-side guard on top of the middleware: login required, plan not required (the paywall sits on analysis).
// The middleware (src/middleware.ts) already redirects signed-out visitors before the page loads.
export default function AppLayout({ children }: { children: ReactNode }) {
  const store = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const redirect = !store.ready ? null : !store.session || !store.user ? "/login" : null;

  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (!store.ready || redirect) return <div className="ui" />;

  return (
    <div className="ui wd">
      <ToastProvider>
      <div className={`wd-shell ${open ? "is-open" : ""}`}>
        <AppSidebar />
        <div className="wd-overlay" onClick={() => setOpen(false)} />
        <div className="wd-main">
          <div className="wd-mobilebar">
            <button type="button" onClick={() => setOpen(true)} aria-label="Open sidebar">
              <PanelLeft size={20} />
            </button>
            <Wordmark height={28} />
          </div>
          <main className="wd-page">{children}</main>
        </div>
      </div>
      </ToastProvider>
    </div>
  );
}
