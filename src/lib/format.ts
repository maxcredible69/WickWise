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

// ---- Date and time entry in the user's format and time zone (Settings) ----------------------------------------------

interface Zoned { y: number; m: number; d: number; h: number; min: number }

function zonedParts(ms: number): Zoned {
  const parts = new Intl.DateTimeFormat("en-US", { ...tz(), year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(ms));
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { y: g("year"), m: g("month"), d: g("day"), h: g("hour") % 24, min: g("minute") };
}

/** Wall-clock date and time in the user's time zone to an ISO instant. */
export function zonedToIso(z: Zoned): string {
  const wall = Date.UTC(z.y, z.m - 1, z.d, z.h, z.min);
  let ms = wall;
  for (let i = 0; i < 2; i++) {
    const p = zonedParts(ms);
    ms += wall - Date.UTC(p.y, p.m - 1, p.d, p.h, p.min);
  }
  return new Date(ms).toISOString();
}

const pad = (n: number) => String(n).padStart(2, "0");
const dateOrder = () => (prefs.numberFormat === "en" ? "mdy" : "dmy");

export const dateInputHint = () => (dateOrder() === "mdy" ? "MM/DD/YYYY" : "DD.MM.YYYY");
export const timeInputHint = () => (prefs.timeFormat === "12h" ? "h:mm AM" : "HH:mm");

export function formatDateInput(iso: string): string {
  const z = zonedParts(new Date(iso).getTime());
  return dateOrder() === "mdy" ? `${pad(z.m)}/${pad(z.d)}/${z.y}` : `${pad(z.d)}.${pad(z.m)}.${z.y}`;
}

export function formatTimeInput(iso: string): string {
  const z = zonedParts(new Date(iso).getTime());
  if (prefs.timeFormat === "24h") return `${pad(z.h)}:${pad(z.min)}`;
  return `${z.h % 12 === 0 ? 12 : z.h % 12}:${pad(z.min)} ${z.h < 12 ? "AM" : "PM"}`;
}

export function parseDateInput(s: string): { y: number; m: number; d: number } | null {
  const m = s.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!m) return null;
  const [a, b, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const [mo, d] = dateOrder() === "mdy" ? [a, b] : [b, a];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? { y, m: mo, d } : null;
}

/** Accepts 24h ("14:30") and 12h ("2:30 pm") whatever the setting says. Empty is handled by the caller. */
export function parseTimeInput(s: string): { h: number; min: number } | null {
  const m = s.trim().toLowerCase().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  if (min > 59) return null;
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (m[3] === "pm" ? 12 : 0);
  } else if (h > 23) return null;
  return { h, min };
}
