"use client";

import { useState, type FormEvent } from "react";
import type { Direction, JournalEntry, TradeResult } from "@/lib/types";
import { formatRR, riskReward } from "@/lib/format";
import { SelectField, TextAreaField, TextField } from "./Field";
import { Card, CardContent, CardFooter, CardHeader } from "./ui";

type Draft = Omit<JournalEntry, "id">;

const num = (v: string) => (v.trim() === "" ? NaN : Number(v.replace(",", ".")));

export function JournalForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<Draft>;
  submitLabel: string;
  onSubmit: (d: Draft) => void;
  onCancel: () => void;
}) {
  const [v, setV] = useState({
    date: (initial?.date ?? new Date().toISOString()).slice(0, 10),
    pair: initial?.pair ?? "",
    direction: (initial?.direction ?? "buy") as Direction,
    entry: initial?.entry?.toString() ?? "",
    stopLoss: initial?.stopLoss?.toString() ?? "",
    takeProfit: initial?.takeProfit?.toString() ?? "",
    result: (initial?.result ?? "open") as TradeResult,
    pnl: initial?.pnl?.toString() ?? "",
    notes: initial?.notes ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));

  const entry = num(v.entry);
  const sl = num(v.stopLoss);
  const tp = num(v.takeProfit);
  const rr = [entry, sl, tp].every(Number.isFinite) ? riskReward(entry, sl, tp) : null;

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!v.pair.trim()) next.pair = "Enter the pair or symbol.";
    if (!(entry > 0)) next.entry = "Enter the entry price.";
    if (!(sl > 0)) next.stopLoss = "Enter the stop loss price.";
    if (!(tp > 0)) next.takeProfit = "Enter the take profit price.";
    if (entry > 0 && sl > 0) {
      if (v.direction === "buy" && sl >= entry) next.stopLoss = "For a buy, the stop loss sits below the entry.";
      if (v.direction === "sell" && sl <= entry) next.stopLoss = "For a sell, the stop loss sits above the entry.";
    }
    if (v.pnl.trim() !== "" && !Number.isFinite(num(v.pnl))) next.pnl = "Enter a number, for example -120.50.";
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({
      date: new Date(`${v.date}T12:00:00`).toISOString(),
      pair: v.pair.trim().toUpperCase(),
      direction: v.direction,
      entry,
      stopLoss: sl,
      takeProfit: tp,
      result: v.result,
      pnl: v.pnl.trim() === "" ? null : num(v.pnl),
      notes: v.notes.trim(),
      analysisId: initial?.analysisId ?? null,
    });
  }

  return (
    <form onSubmit={submit} noValidate>
      <Card>
        <CardHeader title="Trade details" description={rr ? `Planned risk-reward ${formatRR(rr)}` : "Prices at the instrument's own precision."} />
        <CardContent>
          <div className="ui-form-grid">
            <TextField label="Date" type="date" value={v.date} onChange={set("date")} />
            <TextField label="Pair" placeholder="EURUSD" value={v.pair} onChange={set("pair")} error={errors.pair} />
            <SelectField label="Direction" value={v.direction} onChange={set("direction")}>
              <option value="buy">Buy</option>
              <option value="sell">Sell</option>
            </SelectField>
            <TextField label="Entry" numeric value={v.entry} onChange={set("entry")} error={errors.entry} />
            <TextField label="Stop loss" numeric value={v.stopLoss} onChange={set("stopLoss")} error={errors.stopLoss} />
            <TextField label="Take profit" numeric value={v.takeProfit} onChange={set("takeProfit")} error={errors.takeProfit} />
            <SelectField label="Result" value={v.result} onChange={set("result")}>
              <option value="open">Open</option>
              <option value="win">Win</option>
              <option value="loss">Loss</option>
              <option value="breakeven">Breakeven</option>
            </SelectField>
            <TextField label="PnL" numeric placeholder="-120.50" value={v.pnl} onChange={set("pnl")} error={errors.pnl} hint="Account currency. Empty while open." />
            <TextAreaField className="ui-span-all" label="Notes" value={v.notes} onChange={set("notes")} placeholder="What went well, what to change next time" />
          </div>
        </CardContent>
        <CardFooter>
          <button type="submit" className="ui-btn">
            {submitLabel}
          </button>
          <button type="button" className="ui-btn ui-btn--ghost" onClick={onCancel}>
            Cancel
          </button>
        </CardFooter>
      </Card>
    </form>
  );
}
