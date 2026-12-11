import { decimalsFor } from "./instruments";

import type { NumberFormat } from "./types";

// User display preferences (Settings). The store pushes them in before children render, so every formatter below follows them.
const SEPARATORS: Record<NumberFormat, { thousands: string; decimal: string }> = {
  en: { thousands: ",", decimal: "." },
  ch: { thousands: "\u2019", decimal: "." },
  de: { thousands: ".", decimal: "," },
};
let prefs: { numberFormat: NumberFormat; timeFormat: "24h" | "12h"; timeZone: string } = { numberFormat: "en", timeFormat: "24h", timeZone: "" };

export function setFormatPrefs(p: { numberFormat?: NumberFormat; timeFormat?: "24h" | "12h"; timezone?: string }) {
  prefs = { numberFormat: p.numberFormat ?? "en", timeFormat: p.timeFormat ?? "24h", timeZone: p.timezone ?? "" };
}
export const separators = () => SEPARATORS[prefs.numberFormat];

/** Fixed decimals with the user's decimal mark, no grouping. */
export function fixed(value: number, decimals: number): string {
  return value.toFixed(decimals).replace(".", separators().decimal);
}

/** Groups the integer part of a plain "12345.6" string with the user's thousands mark. */
export function groupDigits(plain: string): string {
  const { thousands, decimal } = separators();
  const [i, f] = plain.split(".");
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
  return f === undefined ? g : `${g}${decimal}${f}`;
}

/** Reads what the user typed (their own separators) back into a plain "12345.6" string. */
export function parseLocalized(input: string): string {
  const { thousands, decimal } = separators();
  let t = input.split(thousands).join("");
  if (decimal !== ".") t = t.split(".").join("").split(decimal).join(".");
  return t.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
}

/** Price at the instrument's fixed precision (forex 5, JPY 3, futures 2), no thousands separator. */
export function formatPrice(symbol: string, value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "–";
  return fixed(value, decimalsFor(symbol, value));
}

const SYMBOLS: Record<string, string> = { USD: "$", EUR: "€", CHF: "CHF ", GBP: "£" };

export function formatMoney(value: number, currency = "USD", signed = false): string {
  const abs = groupDigits(Math.abs(value).toFixed(2));
  const sign = value < 0 ? "-" : signed && value > 0 ? "+" : "";
  return `${sign}${SYMBOLS[currency] ?? ""}${abs}`;
}

export function formatNumber(value: number, decimals = 2): string {
  return (value < 0 ? "-" : "") + groupDigits(Math.abs(value).toFixed(decimals));
}

function tz(): { timeZone?: string } {
  if (!prefs.timeZone) return {};
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: prefs.timeZone });
    return { timeZone: prefs.timeZone };
  } catch {
    return {};
  }
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", ...tz() });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", ...tz() });
}

export function formatTime(iso: string): string {
  const h12 = prefs.timeFormat === "12h";
  return new Date(iso).toLocaleTimeString(h12 ? "en-US" : "en-GB", { hour: h12 ? "numeric" : "2-digit", minute: "2-digit", hour12: h12, ...tz() });
}

/** Risk-reward ratio n for "1 : n" against the given target. */
export function riskReward(entry: number | null, stop: number | null, target: number | null): number | null {
  if (entry === null || stop === null || target === null) return null;
  const risk = Math.abs(entry - stop);
  if (risk === 0) return null;
  return Math.abs(target - entry) / risk;
}

export function formatRR(rr: number | null): string {
  return rr === null ? "–" : `1 : ${fixed(rr, 2)}`;
}
