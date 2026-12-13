"use client";

import { useId, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/Toast";
import { INSTRUMENTS, findInstrument } from "@/lib/instruments";
import { dateInputHint, fixed, formatDateInput, formatPrice, formatRR, formatTimeInput, parseDateInput, parseLocalized, parseTimeInput, riskReward, timeInputHint, zonedToIso } from "@/lib/format";
import { formatR, realizedR } from "@/lib/journal";
import type { Direction, JournalEntry, TradeResult } from "@/lib/types";
import "../styles/calculator.css";
import "../styles/trade-form.css";

type Draft = Omit<JournalEntry, "id">;

const UP = "M12 19V5M5 12l7-7 7 7";
const DOWN = "M12 5v14M19 12l-7 7-7-7";
const ALERT = "M12 8v5M12 16.5h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z";

const num = (s: string) => (s.trim() === "" ? NaN : Number(parseLocalized(s)));
const signed = (s: string) => {
  const n = num(s);
  return /^[-−]/.test(s.trim()) ? -n : n;
};
const price = (pair: string, v: number) => formatPrice(pair, v);

function Svg({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="wk-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p className="wk-error" id={`${id}-msg`}>
          <Svg d={ALERT} />
          {error}
        </p>
      ) : hint ? (
        <p className="wk-hint" id={`${id}-msg`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * One form for the journal edit page, the add page and the journal drawer, so all three behave the same:
 * Save is disabled until something changed (edit), PnL only exists for a closed trade, dates follow Settings.
 */
export function TradeForm({
  entry,
  variant = "page",
  submitLabel,
  onSaved,
  onCancel,
  onDeleted,
}: {
  entry?: JournalEntry;
  variant?: "page" | "drawer";
  submitLabel: string;
  onSaved: () => void;
  onCancel: () => void;
  onDeleted?: () => void;
}) {
  const store = useStore();
  const toast = useToast();
  const ids = { pair: useId(), entry: useId(), sl: useId(), tp: useId(), date: useId(), time: useId(), pnl: useId(), notes: useId(), list: useId() };

  const initial = useMemo(() => {
    const iso = entry?.date ?? new Date().toISOString();
    return {
      pair: entry?.pair ?? "",
      direction: (entry?.direction ?? "buy") as Direction,
      entry: entry ? price(entry.pair, entry.entry) : "",
      stopLoss: entry ? price(entry.pair, entry.stopLoss) : "",
      takeProfit: entry ? price(entry.pair, entry.takeProfit) : "",
      date: formatDateInput(iso),
      time: formatTimeInput(iso),
      result: (entry?.result ?? "open") as TradeResult,
      pnl: entry?.pnl === null || entry?.pnl === undefined ? "" : fixed(entry.pnl, 2),
      notes: entry?.notes ?? "",
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((s) => ({ ...s, [k]: val }));

  const dirty = JSON.stringify(v) !== JSON.stringify(initial);
  const closed = v.result !== "open";
  const e = num(v.entry);
  const sl = num(v.stopLoss);
  const tp = num(v.takeProfit);
  const live = [e, sl, tp].every(Number.isFinite);
  const r = closed && live ? realizedR({ result: v.result, entry: e, stopLoss: sl, takeProfit: tp } as JournalEntry) : null;
  const plannedRR = live ? riskReward(e, sl, tp) : null;
  const pairInfo = findInstrument(v.pair.trim().toUpperCase());

  function save(ev: React.FormEvent) {
    ev.preventDefault();
    const next: Record<string, string> = {};
    if (!v.pair.trim()) next.pair = "Enter the pair or symbol.";
    if (!(e > 0)) next.entry = "Enter the entry price.";
    if (!(sl > 0)) next.stopLoss = "Enter the stop loss price.";
    if (!(tp > 0)) next.takeProfit = "Enter the take profit price.";
    if (e > 0 && sl > 0) {
      if (v.direction === "buy" && sl >= e) next.stopLoss = "For a buy, the stop loss sits below the entry.";
      if (v.direction === "sell" && sl <= e) next.stopLoss = "For a sell, the stop loss sits above the entry.";
    }
    if (e > 0 && tp > 0) {
      if (v.direction === "buy" && tp <= e) next.takeProfit = "For a buy, the take profit sits above the entry.";
      if (v.direction === "sell" && tp >= e) next.takeProfit = "For a sell, the take profit sits below the entry.";
    }
    const day = parseDateInput(v.date);
    if (!day) next.date = `Use the format ${dateInputHint()}.`;
    const time = v.time.trim() === "" ? { h: 12, min: 0 } : parseTimeInput(v.time);
    if (!time) next.time = `Use the format ${timeInputHint()}.`;
    if (closed && v.pnl.trim() !== "" && !Number.isFinite(signed(v.pnl))) next.pnl = "Enter a number, for example -120.50.";
    setErrors(next);
    if (Object.keys(next).length || !day || !time) return;

    const draft: Draft = {
      date: zonedToIso({ ...day, ...time }),
      pair: v.pair.trim().toUpperCase(),
      direction: v.direction,
      entry: e,
      stopLoss: sl,
      takeProfit: tp,
      result: v.result,
      pnl: closed && v.pnl.trim() !== "" ? signed(v.pnl) : null,
      notes: v.notes.trim(),
      analysisId: entry?.analysisId ?? null,
    };
    if (entry) {
      store.updateJournalEntry(entry.id, draft);
      toast("Trade updated");
    } else {
      store.addJournalEntry(draft);
      toast("Trade added");
    }
    onSaved();
  }

  const err = (k: string) => (errors[k] ? true : undefined);
  const form = (
    <form className={`wf wf--${variant}`} onSubmit={save} noValidate>
      <div className="wf-row2">
        <Field id={ids.pair} label="Pair" error={errors.pair} hint={pairInfo?.name}>
          <input id={ids.pair} className="wk-input" list={ids.list} autoComplete="off" autoCapitalize="characters" placeholder="EURUSD" value={v.pair} onChange={(ev) => set("pair", ev.target.value)} aria-invalid={err("pair")} aria-describedby={errors.pair || pairInfo ? `${ids.pair}-msg` : undefined} />
          <datalist id={ids.list}>
            {INSTRUMENTS.map((i) => (
              <option key={i.symbol} value={i.symbol}>
                {i.name}
              </option>
            ))}
          </datalist>
        </Field>
        <div className="wk-field">
          <span className="wk-lbl" id={`${ids.pair}-dir`}>
            Direction
          </span>
          <div className="wk-seg" role="radiogroup" aria-labelledby={`${ids.pair}-dir`}>
            {(["buy", "sell"] as const).map((d) => (
              <button key={d} type="button" role="radio" aria-checked={v.direction === d} className={v.direction === d ? `is-on is-${d}` : ""} onClick={() => set("direction", d)}>
                <Svg d={d === "buy" ? UP : DOWN} />
                {d === "buy" ? "Buy" : "Sell"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="wf-row3">
        {(
          [
            ["entry", "Entry", ids.entry, "entry"],
            ["stopLoss", "Stop loss", ids.sl, "stopLoss"],
            ["takeProfit", "Take profit", ids.tp, "takeProfit"],
          ] as const
        ).map(([key, label, id]) => (
          <Field key={key} id={id} label={label} error={errors[key]}>
            <input id={id} className="wk-input" inputMode="decimal" autoComplete="off" value={v[key]} onChange={(ev) => set(key, ev.target.value)} aria-invalid={err(key)} aria-describedby={errors[key] ? `${id}-msg` : undefined} />
          </Field>
        ))}
      </div>
      {plannedRR !== null && <p className="wk-hint" style={{ marginTop: "-0.5rem" }}>Planned risk-reward {formatRR(plannedRR)}</p>}

      <div className="wf-row2">
        <Field id={ids.date} label="Date" error={errors.date}>
          <input id={ids.date} className="wk-input" inputMode="numeric" autoComplete="off" placeholder={dateInputHint()} value={v.date} onChange={(ev) => set("date", ev.target.value)} aria-invalid={err("date")} aria-describedby={errors.date ? `${ids.date}-msg` : undefined} />
        </Field>
        <Field id={ids.time} label="Time" error={errors.time}>
          <input id={ids.time} className="wk-input" inputMode="numeric" autoComplete="off" placeholder={timeInputHint()} value={v.time} onChange={(ev) => set("time", ev.target.value)} aria-invalid={err("time")} aria-describedby={errors.time ? `${ids.time}-msg` : undefined} />
        </Field>
      </div>

      <div className="wf-row2">
        <Field id={`${ids.pnl}-res`} label="Result">
          <select
            id={`${ids.pnl}-res`}
            className="wk-input wk-select"
            value={v.result}
            onChange={(ev) => {
              const result = ev.target.value as TradeResult;
              setV((s) => ({ ...s, result, pnl: result === "open" ? "" : s.pnl }));
              if (result === "open") setErrors((x) => ({ ...x, pnl: "" }));
            }}
          >
            <option value="open">Open</option>
            <option value="win">Win</option>
            <option value="loss">Loss</option>
            <option value="breakeven">Breakeven</option>
          </select>
        </Field>
        <div>
          <Field id={ids.pnl} label="PnL" error={errors.pnl} hint={closed ? "Account currency." : "Set a result to enter PnL."}>
            <input id={ids.pnl} className="wk-input" inputMode="decimal" autoComplete="off" disabled={!closed} placeholder={closed ? "-120.50" : "—"} value={closed ? v.pnl : ""} onChange={(ev) => set("pnl", ev.target.value)} aria-invalid={err("pnl")} aria-describedby={`${ids.pnl}-msg`} />
          </Field>
          {closed && r !== null && (
            <p className="wf-r" aria-live="polite">
              <span className="ww-num">{formatR(r)}</span>
            </p>
          )}
        </div>
      </div>

      <Field id={ids.notes} label="Notes">
        <textarea id={ids.notes} className="wk-input wf-notes" rows={4} placeholder="What went well, what to change next time" value={v.notes} onChange={(ev) => set("notes", ev.target.value)} />
      </Field>

      <div className="wf-actions">
        <div className="wf-actions__main">
          <button type="submit" className="wk-btn wk-btn--primary" disabled={!!entry && !dirty}>
            {submitLabel}
          </button>
          <button type="button" className="wk-btn wk-btn--secondary" onClick={onCancel}>
            Cancel
          </button>
        </div>
        {entry &&
          onDeleted &&
          (confirm ? (
            <div className="wf-confirm" role="group" aria-label="Delete this trade?">
              <span>Delete this trade? This can&apos;t be undone.</span>
              <div className="wf-confirm__btns">
                <button type="button" className="wk-btn wk-btn--secondary" onClick={() => setConfirm(false)}>
                  Keep
                </button>
                <button
                  type="button"
                  className="wk-btn wf-danger"
                  autoFocus
                  onClick={() => {
                    store.deleteJournalEntry(entry.id);
                    toast("Trade deleted");
                    onDeleted();
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="wf-delete" onClick={() => setConfirm(true)}>
              Delete trade
            </button>
          ))}
      </div>
    </form>
  );

  return variant === "page" ? <section className="wd-panel wf-panel wf-page" aria-label="Trade details">{form}</section> : form;
}
