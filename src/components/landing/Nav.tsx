"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/labels";

const NAV: Array<[string, string]> = [
  ["how", "How it works"],
  ["features", "What you get"],
  ["pricing", "Pricing"],
  ["faq", "FAQ"],
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("");

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // Current section: only while at least 40% of it (or of the viewport, for tall sections) is visible, so nothing is active in the hero.
  useEffect(() => {
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const room = Math.min(e.boundingClientRect.height, e.rootBounds?.height ?? window.innerHeight);
          visible.set(e.target.id, room > 0 ? e.intersectionRect.height / room : 0);
        });
        const hit = NAV.map(([id]) => id).filter((id) => (visible.get(id) ?? 0) >= 0.4);
        setActive(hit.length ? hit.reduce((best, id) => ((visible.get(id) ?? 0) > (visible.get(best) ?? 0) ? id : best)) : "");
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    NAV.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!menu) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [menu]);

  return (
    <header className={`wl-nav ${scrolled || menu ? "is-scrolled" : ""}`}>
      <div className="wl-nav__in">
        <Link href="/" aria-label="Wickwise home" className="wl-nav__logo">
          <Wordmark height={scrolled ? 26 : 30} />
        </Link>
        <nav className="wl-nav__links" aria-label="Sections">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? "true" : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <div className="wl-nav__cta">
          <Link href="/login" className="wl-nav__login">
            Log in
          </Link>
          <Link href="/signup" className="wl-pill wl-pill--sm">
            Get started
          </Link>
          <button type="button" className="wl-burger" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="wl-mobile" onClick={() => setMenu((m) => !m)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={menu ? "M6 6l12 12M18 6L6 18" : "M4 8h16M4 16h16"} />
            </svg>
          </button>
        </div>
      </div>
      {menu && (
        <nav id="wl-mobile" className="wl-nav__mobile" aria-label="Sections">
          {NAV.map(([id, label]) => (
            <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>
              {label}
            </a>
          ))}
          <Link href="/login" onClick={() => setMenu(false)}>
            Log in
          </Link>
        </nav>
      )}
    </header>
  );
}
