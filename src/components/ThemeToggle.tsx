"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icon";

type Theme = "dark" | "light";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    setTheme((document.documentElement.dataset.theme as Theme) || "dark");
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("wickwise:theme", next);
    } catch {
      /* ignore */
    }
    setTheme(next);
  }

  return (
    <button type="button" className="ww-button ww-button--ghost ww-button--sm label" onClick={toggle}>
      <Icon name={theme === "dark" ? "sun" : "moon"} />
      {theme === "dark" ? "Light" : "Dark"}
    </button>
  );
}

/** Runs before paint so the stored theme applies without a flash. Dark is the default. */
export const themeScript = `try{var t=localStorage.getItem("wickwise:theme");if(!t&&/^\\/(login|signup|forgot-password|verify-email)/.test(location.pathname))t="light";document.documentElement.dataset.theme=t==="light"?"light":"dark"}catch(e){document.documentElement.dataset.theme="dark"}`;
