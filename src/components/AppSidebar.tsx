"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/types";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./labels";

// No group labels: groups are separated by space only (design-system: no eyebrows).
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

/** UsageMeter from the design system. The only place the plan is shown. */
function SidebarUsage() {
  const store = useStore();
  const sub = store.subscription?.status === "active" ? store.subscription : null;
  if (!sub) {
    return (
      <div className="ui-side-usage">
        <p className="label">No active plan</p>
        <Link href="/billing" className="ww-link body-sm">
          Choose a plan
        </Link>
      </div>
    );
  }
  const used = store.usage.month;
  const limit = store.limit;
  const pct = Math.min(100, (used / limit) * 100);
  const near = pct >= 90;
  return (
    <div className={`ww-meter ui-side-usage ${near ? "ww-meter--near" : ""}`}>
      <div className="ww-meter__head">
        <span className="label">{PLAN_LIMITS[sub.plan].label}</span>
        <span className="body-sm ww-num">
          {used} of {limit}
        </span>
      </div>
      <div className="ww-meter__track" role="progressbar" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used} aria-label="Analyses used this month">
        <div className="ww-meter__fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="ww-meter__note caption">{near ? `Almost at your limit. Resets ${formatDate(sub.periodEnd)}.` : `Resets ${formatDate(sub.periodEnd)}.`}</p>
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

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const account = store.user?.isAdmin ? [...ACCOUNT, { href: "/admin", label: "Admin" }] : ACCOUNT;

  const navList = (items: Array<{ href: string; label: string }>) => (
    <ul className="ui-nav">
      {items.map(({ href, label }) => (
        <li key={href}>
          <Link href={href} className={`ui-nav__item label ${isActive(href) ? "is-active" : ""}`} aria-current={isActive(href) ? "page" : undefined}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <aside className="ui-sidebar" aria-label="Sidebar">
      <div className="ui-sidebar__header">
        <Link href="/dashboard" className="ww-wordmark-link ui-side-brand" aria-label="Wickwise dashboard">
          <Wordmark size={22} />
        </Link>
      </div>

      <nav className="ui-sidebar__content" aria-label="Main">
        {navList(MAIN)}
        {navList(account)}
      </nav>

      <div className="ui-sidebar__footer">
        <SidebarUsage />
        <div className="ui-side-row">
          <div className="ui-user" ref={menuRef}>
            {menu && (
              <div className="ui-menu" role="menu">
                <p className="ui-menu__label body-sm ww-muted">{store.user?.email}</p>
                <div className="ui-menu__sep" />
                <button
                  role="menuitem"
                  type="button"
                  className="ui-menu__item label"
                  onClick={() => {
                    store.logout();
                    router.push("/");
                  }}
                >
                  Log out
                </button>
              </div>
            )}
            <button type="button" className="ui-user__btn label" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              {store.user?.name ?? "Account"}
            </button>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
