import type { Instrument } from "./instruments";

export interface RiskInput {
  accountSize: number;
  riskPct: number;
  entry: number;
  stopLoss: number;
  instrument: Instrument;
  /** Forex only: value of one pip for one standard lot, in account currency. */
  pipValuePerLot?: number;
}

export interface RiskOutput {
  riskAmount: number;
  distance: number; // in pips or ticks
  distanceUnit: "pips" | "ticks";
  size: number; // lots (forex, 2 decimals) or whole contracts (futures)
  sizeUnit: "lots" | "contracts";
  actualRisk: number;
}

/**
 * Pip value per standard lot (100,000 units) in USD, when it can be derived
 * from the pair alone: quote currency USD, or base currency USD using the entry price.
 */
export function defaultPipValueUsd(inst: Instrument, entry: number): number | null {
  if (inst.kind !== "forex") return null;
  const units = 100_000;
  if (inst.symbol.endsWith("USD")) return units * inst.step;
  if (inst.symbol.startsWith("USD") && entry > 0) return (units * inst.step) / entry;
  return null;
}

export function calculatePosition(input: RiskInput): RiskOutput | null {
  const { accountSize, riskPct, entry, stopLoss, instrument } = input;
  if (!(accountSize > 0) || !(riskPct > 0) || !(entry > 0) || !(stopLoss > 0) || entry === stopLoss) return null;

  const riskAmount = (accountSize * riskPct) / 100;
  const distance = Math.abs(entry - stopLoss) / instrument.step;

  if (instrument.kind === "forex") {
    const pv = input.pipValuePerLot;
    if (!pv || pv <= 0) return null;
    const lots = Math.floor((riskAmount / (distance * pv)) * 100) / 100;
    return { riskAmount, distance, distanceUnit: "pips", size: lots, sizeUnit: "lots", actualRisk: lots * distance * pv };
  }

  const tv = instrument.tickValue ?? 0;
  if (tv <= 0) return null;
  const contracts = Math.floor(riskAmount / (distance * tv));
  return { riskAmount, distance, distanceUnit: "ticks", size: contracts, sizeUnit: "contracts", actualRisk: contracts * distance * tv };
}
