// Fake analysis engine for the frontend-only phase. Replaced by the server route
// that calls the Anthropic API once the backend exists.
import type { Analysis, Verdict, Zone } from "./types";
import { findInstrument } from "./instruments";

const BASE_PRICES: Record<string, number> = {
  EURUSD: 1.0842, GBPUSD: 1.2715, AUDUSD: 0.6581, USDJPY: 151.42, USDCHF: 0.8834,
  GBPJPY: 191.42, EURGBP: 0.8527, ES: 6042.25, MES: 6042.25, NQ: 21480.25, MNQ: 21480.25, CL: 71.84, GC: 2651.4,
};
const TIMEFRAMES = ["M5", "M15", "H1", "H4", "D1"];

const REASONS: Record<Verdict, string[]> = {
  buy: [
    "Price swept the Asian session low, then closed back above it.",
    "Higher low printed above the prior demand zone.",
    "Break of structure to the upside on the last impulse leg.",
    "Pullback held the 50 percent retracement of the move.",
    "Momentum candles close near their highs with small upper wicks.",
  ],
  sell: [
    "Price rejected the weekly resistance with a long upper wick.",
    "Lower high formed below the previous supply zone.",
    "Break of structure to the downside on the last impulse leg.",
    "Retest of the broken support now acting as resistance.",
    "Bearish engulfing candle at the session high.",
  ],
  none: [
    "Price is ranging between two nearby levels with no clear bias.",
    "Recent candles overlap heavily, structure is unclear.",
    "Major resistance and support are too close for a clean risk-reward.",
    "No confirmed break of structure on this timeframe.",
  ],
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function round(symbol: string, v: number): number {
  const inst = findInstrument(symbol);
  const step = inst?.kind === "futures" ? inst.step : Math.pow(10, -(inst?.decimals ?? 4));
  return Math.round(v / step) * step;
}

export function guessPair(context: string): string | null {
  const upper = context.toUpperCase();
  return Object.keys(BASE_PRICES).sort((a, b) => b.length - a.length).find((s) => upper.includes(s)) ?? null;
}

export function generateMockAnalysis(input: {
  id: string;
  imageUrl: string | null;
  context: string;
  mode: "standard" | "deep";
  pair?: string;
  verdict?: Verdict;
  createdAt?: string;
}): Analysis {
  const pair = input.pair ?? guessPair(input.context) ?? pick(Object.keys(BASE_PRICES));
  const r = Math.random();
  const verdict: Verdict = input.verdict ?? (r < 0.42 ? "buy" : r < 0.82 ? "sell" : "none");
  const base = BASE_PRICES[pair] * (1 + (Math.random() - 0.5) * 0.01);
  const unit = base * 0.0025;
  const s = (v: number) => round(pair, v);

  const zones: Zone[] = [
    { kind: "resistance", label: "Session high", from: s(base + unit * 2.6), to: s(base + unit * 3) },
    { kind: "support", label: "Demand zone", from: s(base - unit * 2.2), to: s(base - unit * 1.8) },
    { kind: "other", label: "Previous day close", from: s(base + unit * 0.4), to: s(base + unit * 0.4) },
  ];

  const reasons = [...REASONS[verdict]].sort(() => Math.random() - 0.5).slice(0, verdict === "none" ? 3 : 4);

  if (verdict === "none") {
    return {
      id: input.id, createdAt: input.createdAt ?? new Date().toISOString(), imageUrl: input.imageUrl,
      context: input.context, pair, timeframe: pick(TIMEFRAMES), verdict, confidence: 20 + Math.floor(Math.random() * 20),
      entry: null, stopLoss: null, takeProfit: null, breakEven: null, zones, reasons,
      invalidation: "Re-analyze once price breaks and closes outside the current range.",
      mode: input.mode, journalEntryId: null,
    };
  }

  const dir = verdict === "buy" ? 1 : -1;
  const entry = s(base);
  const stopLoss = s(base - dir * unit);
  const takeProfit = s(base + dir * unit * 2.2);
  const breakEven = s(base + dir * unit * 1.0);
  // Demo only: positions follow the spacing of the levels. The real API returns positions read from the image.
  const hi = Math.max(takeProfit, breakEven, entry, stopLoss);
  const lo = Math.min(takeProfit, breakEven, entry, stopLoss);
  const at = (p: number) => 0.14 + 0.72 * ((hi - p) / (hi - lo || 1));
  return {
    id: input.id, createdAt: input.createdAt ?? new Date().toISOString(), imageUrl: input.imageUrl,
    context: input.context, pair, timeframe: pick(TIMEFRAMES), verdict,
    confidence: 55 + Math.floor(Math.random() * 30),
    entry, stopLoss, takeProfit, breakEven,
    overlay: { takeProfit: at(takeProfit), breakEven: at(breakEven), entry: at(entry), stopLoss: at(stopLoss) },
    zones, reasons,
    invalidation: verdict === "buy"
      ? "Invalid if a candle closes below the demand zone before entry triggers."
      : "Invalid if a candle closes above the session high before entry triggers.",
    mode: input.mode, journalEntryId: null,
  };
}

/** Downscales an uploaded image to a JPEG data URL so it fits in localStorage. */
export async function fileToThumbnail(file: File, max = 960): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read the image."));
      el.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
