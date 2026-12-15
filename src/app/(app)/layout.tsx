"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import "../../styles/shell.css";
import { Wordmark } from "@/components/labels";
import { AppSidebar } from "@/components/AppSidebar";
import { useStore } from "@/lib/store";
import { ToastProvider, useToast } from "@/components/Toast";

/** Turns a failed save in the store into a toast, and shows a banner when the account data could not be loaded. */
function StoreNotices() {
  const store = useStore();
  const toast = useToast();
  useEffect(() => {
    if (store.syncError) {
      toast(store.syncError, "error");
      store.clearSyncError();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.syncError]);
  if (!store.loadFailed) return null;
  return (
    <p className="wd-loadfail" role="alert">
      Some of your data could not be loaded. What you see may be incomplete.{" "}
      <button type="button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </p>
  );
}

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
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M9 4v16" />
              </svg>
            </button>
            <Wordmark height={28} />
          </div>
          <main className="wd-page">
            <StoreNotices />
            {children}
          </main>
        </div>
      </div>
      </ToastProvider>
    </div>
  );
}
