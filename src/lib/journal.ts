import type { JournalEntry } from "./types";
import { fixed, riskReward } from "./format";

export interface JournalStats {
  total: number;
  closed: number;
  wins: number;
  losses: number;
  breakeven: number;
  open: number;
  winRate: number | null;
  avgRR: number | null;
  pnl: number;
}

/** Stats come only from the user's own entries. Win rate counts wins against wins + losses. */
export function computeStats(entries: JournalEntry[]): JournalStats {
  const wins = entries.filter((e) => e.result === "win").length;
  const losses = entries.filter((e) => e.result === "loss").length;
  const breakeven = entries.filter((e) => e.result === "breakeven").length;
  const open = entries.filter((e) => e.result === "open").length;
  const closed = entries.filter((e) => e.result !== "open").length;
  const rrs = entries.map((e) => riskReward(e.entry, e.stopLoss, e.takeProfit)).filter((v): v is number => v !== null);
  return {
    total: entries.length,
    closed,
    wins,
    losses,
    breakeven,
    open,
    winRate: wins + losses > 0 ? (wins / (wins + losses)) * 100 : null,
    avgRR: rrs.length ? rrs.reduce((a, b) => a + b, 0) / rrs.length : null,
    pnl: entries.reduce((sum, e) => sum + (e.pnl ?? 0), 0),
  };
}

function csvCell(v: string | number | null): string {
  if (v === null) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function journalToCsv(entries: JournalEntry[]): string {
  const header = ["date", "pair", "direction", "entry", "stop_loss", "take_profit", "result", "pnl", "notes"];
  const rows = entries.map((e) =>
    [e.date.slice(0, 10), e.pair, e.direction, e.entry, e.stopLoss, e.takeProfit, e.result, e.pnl, e.notes].map(csvCell).join(","),
  );
  return [header.join(","), ...rows].join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Realized R of a trade: planned reward-to-risk for a win, -1 for a loss, 0 for breakeven, null while open. */
export function realizedR(e: JournalEntry): number | null {
  if (e.result === "open") return null;
  if (e.result === "loss") return -1;
  if (e.result === "breakeven") return 0;
  return riskReward(e.entry, e.stopLoss, e.takeProfit);
}

export function formatR(r: number | null): string {
  if (r === null) return "–";
  const v = Math.abs(r) < 0.05 ? 0 : r;
  return `${v > 0 ? "+" : ""}${fixed(v, 1)}R`;
}
