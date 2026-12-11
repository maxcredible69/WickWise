// Demo data for the frontend-only phase. All names and numbers are fictional.
import type { AdminUserRow, Analysis, JournalEntry, Settings, Subscription, Usage, User } from "./types";
import { generateMockAnalysis } from "./mock-analysis";

function daysAgo(n: number, hour = 14): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 12, 0, 0);
  return d.toISOString();
}

function monthStart(): string {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
}

function nextMonthStart(): string {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).toISOString();
}

export const seedUser = (): User => ({
  id: "u_demo",
  name: "Alex Morgan",
  email: "alex@example.com",
  isAdmin: true,
  createdAt: daysAgo(64),
});

export const seedSubscription = (): Subscription => ({
  plan: "pro",
  status: "active",
  periodStart: monthStart(),
  periodEnd: nextMonthStart(),
});

export const seedSettings = (): Settings => ({
  accountSize: 25000,
  defaultRiskPct: 1,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  currency: "USD",
  language: "en",
  theme: "system",
  timeFormat: "24h",
  numberFormat: "en",
  defaultInstrument: "EURUSD",
});

export const seedUsage = (): Usage => ({ month: 37, today: 3 });

/** Demo timestamps must never lie in the future: if a time is later than now, move it to a few hours ago today. */
export function notInFuture(iso: string, slot = 0): string {
  const now = Date.now();
  if (new Date(iso).getTime() <= now - 60_000) return iso;
  return new Date(now - (slot + 1) * 55 * 60_000).toISOString();
}

export function seedAnalyses(): Analysis[] {
  const specs: Array<[string, "buy" | "sell" | "none", number, string]> = [
    ["EURUSD", "buy", 0, "Intraday, London session"],
    ["NQ", "sell", 0, "Scalping, NY open"],
    ["GBPJPY", "none", 1, ""],
    ["ES", "buy", 2, "Swing"],
    ["USDJPY", "sell", 3, ""],
    ["GBPUSD", "buy", 5, "Day trading"],
  ];
  return specs.map(([pair, verdict, ago, context], i) =>
    generateMockAnalysis({ id: `a_seed_${i}`, imageUrl: null, context, mode: "standard", pair, verdict, createdAt: notInFuture(daysAgo(ago, 15 - i), i) }),
  );
}

export function seedJournal(): JournalEntry[] {
  const rows: Array<Omit<JournalEntry, "id" | "analysisId">> = [
    { date: daysAgo(1), pair: "EURUSD", direction: "buy", entry: 1.0851, stopLoss: 1.0822, takeProfit: 1.092, result: "win", pnl: 412, notes: "Clean sweep of the Asian low." },
    { date: daysAgo(2), pair: "NQ", direction: "sell", entry: 21480.25, stopLoss: 21512, takeProfit: 21402.5, result: "loss", pnl: -318, notes: "Entered before confirmation." },
    { date: daysAgo(3), pair: "GBPJPY", direction: "buy", entry: 191.42, stopLoss: 190.98, takeProfit: 192.3, result: "breakeven", pnl: 0, notes: "" },
    { date: daysAgo(6), pair: "ES", direction: "buy", entry: 6031.5, stopLoss: 6024, takeProfit: 6050, result: "win", pnl: 925, notes: "Held through the news candle." },
    { date: daysAgo(8), pair: "GBPUSD", direction: "sell", entry: 1.2741, stopLoss: 1.2768, takeProfit: 1.2689, result: "win", pnl: 520, notes: "" },
    { date: daysAgo(9), pair: "USDJPY", direction: "sell", entry: 151.84, stopLoss: 152.21, takeProfit: 151.02, result: "loss", pnl: -250, notes: "Stopped by a spike." },
    { date: daysAgo(12), pair: "MNQ", direction: "buy", entry: 21210, stopLoss: 21180, takeProfit: 21290, result: "win", pnl: 160, notes: "" },
    { date: daysAgo(0), pair: "EURUSD", direction: "sell", entry: 1.0874, stopLoss: 1.0896, takeProfit: 1.083, result: "open", pnl: null, notes: "Waiting for London close." },
    // Older trades so the equity curve has a longer history (fictional values).
    { date: daysAgo(18), pair: "ES", direction: "sell", entry: 6012.25, stopLoss: 6020, takeProfit: 5990, result: "loss", pnl: -388, notes: "" },
    { date: daysAgo(24), pair: "EURUSD", direction: "buy", entry: 1.0792, stopLoss: 1.077, takeProfit: 1.0845, result: "win", pnl: 530, notes: "" },
    { date: daysAgo(31), pair: "GBPUSD", direction: "buy", entry: 1.2655, stopLoss: 1.2631, takeProfit: 1.2712, result: "win", pnl: 410, notes: "" },
    { date: daysAgo(39), pair: "NQ", direction: "buy", entry: 20890, stopLoss: 20850, takeProfit: 20990, result: "loss", pnl: -400, notes: "" },
    { date: daysAgo(46), pair: "USDJPY", direction: "buy", entry: 150.12, stopLoss: 149.8, takeProfit: 150.9, result: "breakeven", pnl: 0, notes: "" },
    { date: daysAgo(55), pair: "MES", direction: "sell", entry: 5930, stopLoss: 5942, takeProfit: 5900, result: "win", pnl: 150, notes: "" },
    { date: daysAgo(63), pair: "EURGBP", direction: "sell", entry: 0.8561, stopLoss: 0.8579, takeProfit: 0.8512, result: "loss", pnl: -230, notes: "" },
    { date: daysAgo(77), pair: "GBPJPY", direction: "sell", entry: 193.4, stopLoss: 193.9, takeProfit: 192.1, result: "win", pnl: 610, notes: "" },
  ];
  return rows.map((r, i) => ({ ...r, id: `j_seed_${i}`, analysisId: null }));
}

export function seedAdminUsers(): AdminUserRow[] {
  const names: Array<[string, "pro" | "ultra" | null, AdminUserRow["status"], number, number]> = [
    ["Alex Morgan", "pro", "active", 64, 37],
    ["Jamie Fischer", "ultra", "active", 41, 152],
    ["Sam Okafor", "pro", "active", 33, 88],
    ["Robin Keller", "ultra", "past_due", 29, 12],
    ["Taylor Brandt", "pro", "canceled", 90, 0],
    ["Noa Lindqvist", "ultra", "active", 12, 61],
    ["Chris Daniels", "pro", "active", 7, 19],
    ["Mika Rossi", null, "none", 2, 0],
  ];
  return names.map(([name, plan, status, ago, used], i) => ({
    id: `u_${i}`,
    name,
    email: `${name.split(" ")[0].toLowerCase()}@example.com`,
    plan,
    status,
    createdAt: daysAgo(ago),
    analysesThisMonth: used,
    // Rough working value: about $0.018 per standard analysis, $0.026 per deep analysis.
    aiCostThisMonth: used * (plan === "ultra" ? 0.026 : 0.018),
    suspended: false,
  }));
}
