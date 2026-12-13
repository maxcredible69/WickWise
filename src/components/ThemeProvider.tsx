"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import type { ThemePref } from "@/lib/types";

const KEY = "wickwise:theme";
/** Dark theme is built but switched off for now: everything resolves to light. Flip to true to enable. */
export const DARK_ENABLED = true;
const AUTH = /^\/(login|signup|forgot-password|verify-email)/;
/** The landing page starts dark (the design system's primary theme) unless the visitor picked Light. */
const LANDING = /^\/$/;

/**
 * Runs in <head> before first paint, so the stored choice applies without a flash.
 * Preference: light | dark | system (default). The sign-in pages are light only.
 */
export const themeScript = `try{var p=localStorage.getItem("${KEY}");var a=${AUTH}.test(location.pathname);var d=${LANDING}.test(location.pathname);var r=a||!${DARK_ENABLED}?"light":p==="light"||p==="dark"?p:d?"dark":(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");var h=document.documentElement;h.dataset.theme=r;h.style.colorScheme=r}catch(e){document.documentElement.dataset.theme="light"}`;

interface ThemeCtx {
  pref: ThemePref;
  resolved: "light" | "dark";
  setPref: (p: ThemePref) => void;
}
const Ctx = createContext<ThemeCtx>({ pref: "system", resolved: "light", setPref: () => {} });
export const useTheme = () => useContext(Ctx);

function read(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || (v === "dark" && DARK_ENABLED) ? v : "system";
  } catch {
    return "system";
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  const pathname = usePathname();
  const [pref, setPrefState] = useState<ThemePref>("system");
  const [systemDark, setSystemDark] = useState(false);

  // Initial values come from localStorage (same source as the inline script).
  useEffect(() => {
    setPrefState(read());
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // A browser without a stored choice takes it from the profile once the store is loaded.
  const profileTheme = store.ready ? store.settings.theme : undefined;
  useEffect(() => {
    if (!profileTheme) return;
    try {
      if (localStorage.getItem(KEY) === null && profileTheme !== "system" && (DARK_ENABLED || profileTheme !== "dark")) setPrefState(profileTheme);
    } catch {
      /* ignore */
    }
  }, [profileTheme]);

  const resolved: "light" | "dark" = AUTH.test(pathname) || !DARK_ENABLED ? "light" : pref === "system" ? (LANDING.test(pathname) || systemDark ? "dark" : "light") : pref;

  useEffect(() => {
    const h = document.documentElement;
    h.dataset.theme = resolved;
    h.style.colorScheme = resolved;
  }, [resolved]);

  const setPref = useCallback(
    (p: ThemePref) => {
      setPrefState(p);
      try {
        localStorage.setItem(KEY, p);
      } catch {
        /* ignore */
      }
      store.updateSettings({ theme: p });
    },
    [store],
  );

  const value = useMemo(() => ({ pref, resolved, setPref }), [pref, resolved, setPref]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
