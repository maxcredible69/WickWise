import { z } from "zod";

/** What the model returns for one chart. Validated again on the server before anything is saved. */
export const AnalysisOutput = z.object({
  is_chart: z.boolean().describe("True only if the image is a price chart of a financial instrument (candles, bars or a line with a price axis)."),
  pair: z.string().describe("Instrument symbol as shown on the chart, uppercase, no spaces, e.g. EURUSD, NQ, GC. Empty string if unreadable."),
  timeframe: z.string().describe("Chart timeframe as shown, e.g. M5, M15, H1, H4, D1. Empty string if unreadable."),
  verdict: z.enum(["buy", "sell", "none"]).describe("buy, sell, or none when there is no clean setup."),
  confidence: z.number().describe("Integer from 0 to 100. How clean the setup is, not a probability of profit. Use a low value with verdict none."),
  entry: z.number().nullable().describe("Entry price. null when verdict is none."),
  stop_loss: z.number().nullable().describe("Stop loss price. null when verdict is none."),
  take_profit: z.number().nullable().describe("The single take profit price. null when verdict is none."),
  break_even: z.number().nullable().describe("Price at which the trader can move the stop loss to the entry price (break even). Strictly between entry and take profit. null when verdict is none."),
  zones: z
    .array(z.object({ kind: z.enum(["support", "resistance", "other"]), label: z.string(), from: z.number(), to: z.number() }))
    .describe("Key zones visible on the chart, from the lower to the higher price. At most 4."),
  reasons: z.array(z.string()).describe("Short reasons, one sentence each, grounded only in what is visible on the chart."),
  invalidation: z.string().describe("One sentence stating the condition that makes the setup invalid, e.g. 'A candle closes below 1.0815.'"),
});
export type AnalysisOutputT = z.infer<typeof AnalysisOutput>;
