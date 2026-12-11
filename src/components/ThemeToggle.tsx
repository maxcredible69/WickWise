"use client";

import { Icon } from "./Icon";
import { useTheme } from "./ThemeProvider";

/** Quick switch for the public pages: flips between light and dark. */
export function ThemeToggle() {
  const { resolved, setPref } = useTheme();
  const dark = resolved === "dark";
  return (
    <button type="button" className="ww-button ww-button--ghost ww-button--sm label" onClick={() => setPref(dark ? "light" : "dark")}>
      <Icon name={dark ? "sun" : "moon"} />
      {dark ? "Light" : "Dark"}
    </button>
  );
}
