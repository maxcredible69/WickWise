"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/types";
import { Wordmark } from "./labels";

const ICONS: Record<string, string> = {
  "/dashboard": "M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z",
  "/analyze": "M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M8 15l2.5-3 2 2L16 9",
  "/history": "M12 7v5l3 2M21 12a9 9 0 1 1-3-6.7M21 4v4h-4",
  "/journal": "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zM5 17a3 3 0 0 1 3-3h11M9 8h6",
  "/calculator": "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 7h8v3H8zM8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01M16 17.5h.01",
  "/billing": "M3 6h18v12H3zM3 10h18M7 15h3",
  "/settings": "M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6",
  "/profile": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-3.5 3.6-6 8-6s8 2.5 8 6",
  "/admin": "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9 12l2 2 4-4",
};

const MAIN = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/analyze", label: "Analyze chart" },
  { href: "/history", label: "History" },
  { href: "/journal", label: "Journal" },
  { href: "/calculator", label: "Risk calculator" },
];

const ACCOUNT = [
  { href: "/billing", label: "Billing" },
  { href: "/settings", label: "Settings" },
  { href: "/profile", label: "Profile" },
];

/** Plan and monthly usage. The only place the plan is shown. */
function SidebarUsage() {
  const store = useStore();
  const sub = store.subscription?.status === "active" ? store.subscription : null;
  if (!sub) {
    return (
      <div className="wd-usage">
        <p className="wd-usage__head">No active plan</p>
        <Link href="/billing">Choose a plan</Link>
      </div>
    );
  }
  const used = store.usage.month;
  const limit = store.limit;
  const pct = Math.min(100, (used / limit) * 100);
  return (
    <div className="wd-usage">
      <div className="wd-usage__head">
        <span>{PLAN_LIMITS[sub.plan].label}</span>
        <span>
          {used} of {limit}
        </span>
      </div>
      <div className="wd-usage__track" role="progressbar" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used} aria-label="Analyses used this month">
        <div className="wd-usage__fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="wd-usage__note">{pct >= 90 ? `Almost at your limit. Resets ${formatDate(sub.periodEnd)}.` : `Resets ${formatDate(sub.periodEnd)}.`}</p>
    </div>
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const store = useStore();
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  useEffect(() => {
    setMenu(false);
  }, [pathname]);

  // A name that is just the email prefix (set at signup) is not a real name: show the email instead.
  const email = store.user?.email ?? "";
  const rawName = store.user?.name ?? "";
  const isRaw = !rawName || rawName === email.split("@")[0];
  const displayName = isRaw ? email || "Account" : rawName;
  const displaySub = isRaw ? "" : email;

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const account = store.user?.isAdmin ? [...ACCOUNT, { href: "/admin", label: "Admin" }] : ACCOUNT;

  const navList = (items: Array<{ href: string; label: string }>) => (
    <ul className="wd-nav">
      {items.map(({ href, label }) => (
        <li key={href}>
          <Link href={href} className={`wd-nav__item ${isActive(href) ? "is-active" : ""}`} aria-current={isActive(href) ? "page" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={ICONS[href]} />
            </svg>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <aside className="wd-sidebar" aria-label="Sidebar">
      <Link href="/dashboard" className="wd-brand ww-wordmark-link" aria-label="Wickwise dashboard">
        <Wordmark height={32} />
      </Link>

      <nav className="wd-sidebar__main" aria-label="Main">
        {navList(MAIN)}
      </nav>

      <nav className="wd-sidebar__account" aria-label="Account">
        {navList(account)}
      </nav>

      <div className="wd-sidebar__footer">
        <SidebarUsage />
        <div className="wd-user" ref={menuRef}>
          {menu && (
            <div className="wd-menu" role="menu">
              <Link role="menuitem" href="/profile" className="wd-menu__item">
                Profile
              </Link>
              <button
                role="menuitem"
                type="button"
                onClick={async () => {
                  await store.logout();
                  router.push("/");
                }}
              >
                Sign out
              </button>
            </div>
          )}
          <button type="button" className="wd-user__btn" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
            <span className="wd-avatar" aria-hidden="true">
              {displayName.charAt(0).toUpperCase()}
            </span>
            <span className="wd-user__text">
              <span className="wd-user__name">{displayName}</span>
              {displaySub && <span className="wd-user__sub">{displaySub}</span>}
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
