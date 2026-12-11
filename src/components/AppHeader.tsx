"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./labels";

const TABS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/analyze", label: "Analyze" },
  { href: "/journal", label: "Journal" },
  { href: "/calculator", label: "Risk calculator" },
  { href: "/history", label: "History" },
];

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const store = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header className="ww-appheader">
      <div className="ww-container ww-appheader__top">
        <Link href="/dashboard" className="ww-wordmark-link" aria-label="Wickwise dashboard">
          <Wordmark />
        </Link>
        <div className="ww-appheader__right">
          <ThemeToggle />
          <div className="ww-menu" ref={menuRef}>
            <button
              type="button"
              className="ww-button ww-button--secondary ww-button--sm label"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {store.user?.name ?? "Account"}
            </button>
            {menuOpen && (
              <div className="ww-menu__pop" role="menu">
                <Link role="menuitem" className="ww-menu__item label" href="/profile">
                  Profile
                </Link>
                <Link role="menuitem" className="ww-menu__item label" href="/settings">
                  Settings
                </Link>
                {store.user?.isAdmin && (
                  <Link role="menuitem" className="ww-menu__item label" href="/admin">
                    Admin
                  </Link>
                )}
                <hr className="ww-menu__sep" />
                <button
                  role="menuitem"
                  type="button"
                  className="ww-menu__item label"
                  onClick={() => {
                    store.logout();
                    router.push("/");
                  }}
                >
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <nav className="ww-container ww-tabs ww-tabs--scroll" aria-label="Main">
        {TABS.map((t) => {
          const active = pathname === t.href || pathname.startsWith(`${t.href}/`);
          return (
            <Link key={t.href} href={t.href} className="ww-tab label" aria-selected={active} aria-current={active ? "page" : undefined}>
              {t.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
