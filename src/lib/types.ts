// Domain types. They mirror the future Supabase tables so the mock store can be swapped out later.

export type Plan = "standard" | "pro" | "ultra";
export type Direction = "buy" | "sell";
export type Verdict = Direction | "none";
export type TradeResult = "win" | "loss" | "breakeven" | "open";
export type InstrumentKind = "forex" | "futures";
export type Currency = "USD" | "EUR" | "CHF" | "GBP";

export interface User {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  createdAt: string;
  /** New address waiting for confirmation from the mail link (Supabase email change flow). */
  pendingEmail?: string;
}

export interface Subscription {
  plan: Plan;
  status: "active" | "past_due" | "canceled" | "none";
  periodStart: string;
  periodEnd: string;
  /** Downgrade that takes effect when the current period ends. */
  pendingPlan?: Plan;
}

export interface Settings {
  accountSize: number;
  defaultRiskPct: number;
  timezone: string;
  currency: Currency;
  language: "en";
  theme: ThemePref;
  timeFormat: "24h" | "12h";
  numberFormat: NumberFormat;
  defaultInstrument: string;
}

export type ThemePref = "light" | "dark" | "system";
/** 1,234.56 | 1'234.56 | 1.234,56 */
export type NumberFormat = "en" | "ch" | "de";

export interface Zone {
  kind: "support" | "resistance" | "other";
  label: string;
  from: number;
  to: number;
}

export interface Analysis {
  id: string;
  createdAt: string;
  imageUrl: string | null;
  context: string;
  pair: string;
  timeframe: string;
  verdict: Verdict;
  confidence: number;
  entry: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  /** Price at which the stop can be moved to the entry (break even). Between entry and take profit. */
  breakEven: number | null;
  zones: Zone[];
  reasons: string[];
  invalidation: string;
  mode: "standard" | "deep";
  journalEntryId: string | null;
  /** Level positions as fractions (0 top, 1 bottom) of the chart image height. Drawn as lines over the image when present. */
  overlay?: Partial<Record<"takeProfit" | "breakEven" | "entry" | "stopLoss", number>>;
}

export interface JournalEntry {
  id: string;
  date: string;
  pair: string;
  direction: Direction;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  result: TradeResult;
  pnl: number | null;
  notes: string;
  analysisId: string | null;
}

export interface Usage {
  month: number;
  today: number;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  plan: Plan | null;
  status: Subscription["status"];
  createdAt: string;
  analysesThisMonth: number;
  aiCostThisMonth: number;
  suspended: boolean;
}

export const PLAN_LIMITS: Record<Plan, { monthly: number; price: number; label: string }> = {
  standard: { monthly: 15, price: 14.99, label: "Standard" },
  pro: { monthly: 100, price: 29, label: "Pro" },
  ultra: { monthly: 200, price: 49, label: "Ultra" },
};

/** Minimum time between two analyses of the same user (replaces a daily cap: the monthly limit already bounds the cost). */
export const ANALYSIS_COOLDOWN_SECONDS = 60;
