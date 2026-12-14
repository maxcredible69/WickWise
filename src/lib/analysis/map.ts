import type { Analysis, Zone } from "@/lib/types";

export interface AnalysisRow {
  id: string;
  created_at: string;
  image_path: string | null;
  context: string;
  pair: string;
  timeframe: string;
  verdict: Analysis["verdict"];
  confidence: number;
  entry: number | null;
  stop_loss: number | null;
  take_profit: number | null;
  break_even: number | null;
  zones: Zone[];
  reasons: string[];
  invalidation: string;
  mode: Analysis["mode"];
}

const num = (v: number | null) => (v === null || v === undefined ? null : Number(v));

export function rowToAnalysis(r: AnalysisRow, imageUrl: string | null, journalEntryId: string | null): Analysis {
  return {
    id: r.id,
    createdAt: r.created_at,
    imageUrl,
    context: r.context,
    pair: r.pair,
    timeframe: r.timeframe,
    verdict: r.verdict,
    confidence: r.confidence,
    entry: num(r.entry),
    stopLoss: num(r.stop_loss),
    takeProfit: num(r.take_profit),
    breakEven: num(r.break_even),
    zones: r.zones ?? [],
    reasons: r.reasons ?? [],
    invalidation: r.invalidation,
    mode: r.mode,
    journalEntryId,
  };
}
