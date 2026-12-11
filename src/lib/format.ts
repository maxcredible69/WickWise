import { decimalsFor } from "./instruments";

/** Price at the instrument's own precision, thin space as thousands separator. */
export function formatPrice(symbol: string, value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "–";
  const d = decimalsFor(symbol, value);
  const [int, frac] = value.toFixed(d).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return frac ? `${grouped}.${frac}` : grouped;
}

const SYMBOLS: Record<string, string> = { USD: "$", EUR: "€", CHF: "CHF ", GBP: "£" };

export function formatMoney(value: number, currency = "USD", signed = false): string {
  const abs = Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sign = value < 0 ? "-" : signed && value > 0 ? "+" : "";
  return `${sign}${SYMBOLS[currency] ?? ""}${abs}`;
}

export function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/** Risk-reward ratio n for "1 : n" against the given target. */
export function riskReward(entry: number | null, stop: number | null, target: number | null): number | null {
  if (entry === null || stop === null || target === null) return null;
  const risk = Math.abs(entry - stop);
  if (risk === 0) return null;
  return Math.abs(target - entry) / risk;
}

export function formatRR(rr: number | null): string {
  return rr === null ? "–" : `1 : ${rr.toFixed(2)}`;
}
