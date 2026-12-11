import type { InstrumentKind } from "./types";

export interface Instrument {
  symbol: string;
  kind: InstrumentKind;
  name: string;
  decimals: number;
  /** Forex: size of one pip. Futures: size of one tick. */
  step: number;
  /** Futures only: value of one tick per contract in USD. */
  tickValue?: number;
}

export const INSTRUMENTS: Instrument[] = [
  { symbol: "EURUSD", kind: "forex", name: "Euro / US dollar", decimals: 5, step: 0.0001 },
  { symbol: "GBPUSD", kind: "forex", name: "British pound / US dollar", decimals: 5, step: 0.0001 },
  { symbol: "AUDUSD", kind: "forex", name: "Australian dollar / US dollar", decimals: 5, step: 0.0001 },
  { symbol: "USDJPY", kind: "forex", name: "US dollar / Japanese yen", decimals: 3, step: 0.01 },
  { symbol: "USDCHF", kind: "forex", name: "US dollar / Swiss franc", decimals: 5, step: 0.0001 },
  { symbol: "GBPJPY", kind: "forex", name: "British pound / Japanese yen", decimals: 3, step: 0.01 },
  { symbol: "EURGBP", kind: "forex", name: "Euro / British pound", decimals: 5, step: 0.0001 },
  { symbol: "ES", kind: "futures", name: "E-mini S&P 500", decimals: 2, step: 0.25, tickValue: 12.5 },
  { symbol: "MES", kind: "futures", name: "Micro E-mini S&P 500", decimals: 2, step: 0.25, tickValue: 1.25 },
  { symbol: "NQ", kind: "futures", name: "E-mini Nasdaq-100", decimals: 2, step: 0.25, tickValue: 5 },
  { symbol: "MNQ", kind: "futures", name: "Micro E-mini Nasdaq-100", decimals: 2, step: 0.25, tickValue: 0.5 },
  { symbol: "CL", kind: "futures", name: "Crude oil", decimals: 2, step: 0.01, tickValue: 10 },
  { symbol: "GC", kind: "futures", name: "Gold", decimals: 2, step: 0.1, tickValue: 10 },
];

export function findInstrument(symbol: string): Instrument | undefined {
  const clean = symbol.toUpperCase().replace(/[^A-Z]/g, "");
  return INSTRUMENTS.find((i) => i.symbol === clean);
}

/** Decimal places for display; falls back to a guess from the value itself. */
export function decimalsFor(symbol: string, value?: number): number {
  const inst = findInstrument(symbol);
  if (inst) return inst.decimals;
  if (value === undefined) return 2;
  if (value < 10) return 5;
  if (value < 1000) return 3;
  return 2;
}
