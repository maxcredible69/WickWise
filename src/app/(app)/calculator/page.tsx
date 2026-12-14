"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { INSTRUMENTS, findInstrument } from "@/lib/instruments";
import { calculatePosition, defaultPipValueUsd } from "@/lib/risk";
import { fixed, formatMoney, formatNumber, formatPrice, formatRR, groupDigits, parseLocalized } from "@/lib/format";
import type { Direction } from "@/lib/types";
import "../../../styles/calculator.css";

const num = (v: string) => (v.trim() === "" ? NaN : Number(v.replace(",", ".")));
/** Prefill value at the instrument's own precision (no float noise like 1.0869300000000002). */
const fmtPrice = (pair: string, v: number | null | undefined) => (v === null || v === undefined ? "" : formatPrice(pair, v));
const SYMBOL: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", CHF: "CHF" };
const CHIPS = ["0.5", "1", "2"];
const P = { up: "M12 19V5M5 12l7-7 7 7", down: "M12 5v14M19 12l-7 7-7-7", alert: "M12 8v5M12 16.5h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z", chevron: "M9 5l7 7-7 7" };

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Field({ label, error, hint, children, id }: { label: string; error?: string | null; hint?: ReactNode; children: ReactNode; id: string }) {
  return (
    <div className="wk-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p className="wk-error" id={`${id}-msg`}>
          <Icon d={P.alert} />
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

function NumInput({ id, label, value, onChange, error, hint, placeholder }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string | null; hint?: ReactNode; placeholder?: string }) {
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <input id={id} className="wk-input" inputMode="decimal" autoComplete="off" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-msg` : undefined} />
    </Field>
  );
}

function Calculator() {
  const store = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const analysis = store.analyses.find((a) => a.id === params.get("analysis"));
  const ids = { inst: useId(), acc: useId(), risk: useId(), entry: useId(), stop: useId(), tp: useId(), pip: useId() };

  const [symbol, setSymbol] = useState(findInstrument(analysis?.pair ?? "")?.symbol ?? store.settings.defaultInstrument ?? "EURUSD");
  const [direction, setDirection] = useState<Direction>(analysis && analysis.verdict !== "none" ? analysis.verdict : "buy");
  const [account, setAccount] = useState(String(store.settings.accountSize));
  const [risk, setRisk] = useState(String(store.settings.defaultRiskPct));
  const [entry, setEntry] = useState(fmtPrice(analysis?.pair ?? "", analysis?.entry));
  const [stop, setStop] = useState(fmtPrice(analysis?.pair ?? "", analysis?.stopLoss));
  const [tp, setTp] = useState(fmtPrice(analysis?.pair ?? "", analysis?.takeProfit));
  const [pipValue, setPipValue] = useState("");
  const [pipTouched, setPipTouched] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [copied, setCopied] = useState(false);

  // Defaults come from Settings and follow them, until the field is edited by hand.
  const touched = useRef({ account: false, risk: false, symbol: false });
  const { accountSize, defaultRiskPct, defaultInstrument } = store.settings;
  useEffect(() => {
    if (!touched.current.account) setAccount(String(accountSize));
    if (!touched.current.risk) setRisk(String(defaultRiskPct));
    if (!touched.current.symbol && !analysis) setSymbol(defaultInstrument);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountSize, defaultRiskPct, defaultInstrument]);

  // If the store finishes loading after the first render, prefill once from the analysis.
  const prefilled = useRef(!!analysis);
  useEffect(() => {
    if (!analysis || prefilled.current) return;
    prefilled.current = true;
    const inst = findInstrument(analysis.pair);
    if (inst) setSymbol(inst.symbol);
    if (analysis.verdict !== "none") setDirection(analysis.verdict);
    setEntry(fmtPrice(analysis.pair, analysis.entry));
    setStop(fmtPrice(analysis.pair, analysis.stopLoss));
    setTp(fmtPrice(analysis.pair, analysis.takeProfit));
  }, [analysis]);

  const inst = findInstrument(symbol)!;
  const currency = store.settings.currency;
  const e = num(entry);
  const sl = num(stop);
  const tpN = num(tp);
  const autoPip = useMemo(() => defaultPipValueUsd(inst, e), [inst, e]);

  useEffect(() => {
    if (!pipTouched) setPipValue(autoPip ? fixed(autoPip, 2) : "");
  }, [autoPip, pipTouched]);

  const buy = direction === "buy";
  let stopError: string | null = null;
  let tpError: string | null = null;
  if (e > 0 && sl > 0) {
    if (sl === e) stopError = "Stop loss can't be the same as entry.";
    else if (buy && sl > e) stopError = "For a buy, the stop loss must be below entry.";
    else if (!buy && sl < e) stopError = "For a sell, the stop loss must be above entry.";
  }
  if (tp.trim() !== "" && !(tpN > 0)) tpError = "Enter a price above 0.";
  else if (e > 0 && tpN > 0) {
    if (tpN === e) tpError = "Take profit can't be the same as entry.";
    else if (buy && tpN < e) tpError = "For a buy, the take profit must be above entry.";
    else if (!buy && tpN > e) tpError = "For a sell, the take profit must be below entry.";
  }
  const riskError = risk !== "" && !(num(risk) > 0) ? "Enter a percentage above 0." : null;
  const needsPip = inst.kind === "forex" && !(num(pipValue) > 0);

  // Nothing is calculated until the input is valid.
  const valid = !stopError && !tpError && !riskError && e > 0 && sl > 0;
  const out = valid
    ? calculatePosition({ accountSize: num(account), riskPct: num(risk), entry: e, stopLoss: sl, instrument: inst, pipValuePerLot: num(pipValue) })
    : null;

  const forex = inst.kind === "forex";
  const unitValue = forex ? num(pipValue) : inst.tickValue ?? 0;
  const hasTp = tpN > 0 && !tpError;
  const rr = hasTp ? Math.abs(tpN - e) / Math.abs(e - sl) : null;
  const profit = out && hasTp ? out.size * (Math.abs(tpN - e) / inst.step) * unitValue : null;
  const riskHigh = num(risk) > 2;
  // Notional in account currency (USD): forex from units and price, futures from contracts times point value.
  let notional: number | null = null;
  if (out && out.size > 0) {
    if (forex) {
      const units = out.size * 100000;
      notional = inst.symbol.endsWith("USD") ? units * e : inst.symbol.startsWith("USD") ? units : null; // other crosses: needs a conversion rate
    } else notional = out.size * e * ((inst.tickValue ?? 0) / inst.step);
  }
  const leverage = notional !== null && num(account) > 0 ? notional / num(account) : null;
  const sizeText = out ? (forex ? formatNumber(out.size, 2) : String(out.size)) : "";

  async function copy() {
    if (!out) return;
    try {
      await navigator.clipboard.writeText(`${sizeText} ${out.sizeUnit}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  }
  function addToJournal() {
    if (!out || !hasTp) return;
    const j = store.addJournalEntry({
      date: new Date().toISOString(),
      pair: inst.symbol,
      direction,
      entry: e,
      stopLoss: sl,
      takeProfit: tpN,
      result: "open",
      pnl: null,
      notes: `Size ${sizeText} ${out.sizeUnit}, risk ${formatMoney(out.riskAmount, currency)}.`,
      analysisId: analysis?.id ?? null,
    });
    router.push(`/journal/${j.id}?created=1`);
  }

  const showAdvanced = advanced || (forex && needsPip);
  const emptyText = stopError || tpError || riskError ? "Fix the highlighted field to see your size." : forex && needsPip && e > 0 && sl > 0 ? "Enter the pip value under Advanced to see your size." : "Add a stop loss to see your size.";

  return (
    <div className="wk">
      <header className="wd-head">
        <div>
          <h1>Risk calculator</h1>
          <p>Position size from account size, risk and stop distance. Forex and futures.</p>
        </div>
        {analysis && (
          <Link href={`/analyze/${analysis.id}`} className="wk-tag">
            From analysis: {analysis.pair} {analysis.timeframe}
            <Icon d={P.chevron} />
          </Link>
        )}
      </header>

      <div className="wk-grid">
        <section className="wd-panel wk-inputs" aria-label="Inputs">
          <div className="wk-row2">
            <Field id={ids.inst} label="Instrument">
              <select
                id={ids.inst}
                className="wk-input wk-select"
                value={symbol}
                onChange={(ev) => {
                  touched.current.symbol = true;
                  setSymbol(ev.target.value);
                  setPipTouched(false);
                }}
              >
                <optgroup label="Forex">
                  {INSTRUMENTS.filter((i) => i.kind === "forex").map((i) => (
                    <option key={i.symbol} value={i.symbol}>
                      {i.symbol}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Futures">
                  {INSTRUMENTS.filter((i) => i.kind === "futures").map((i) => (
                    <option key={i.symbol} value={i.symbol}>
                      {i.symbol} · {i.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </Field>
            <div className="wk-field">
              <span className="wk-lbl" id="wk-dir">
                Direction
              </span>
              <div className="wk-seg" role="radiogroup" aria-labelledby="wk-dir">
                {(["buy", "sell"] as const).map((d) => (
                  <button key={d} type="button" role="radio" aria-checked={direction === d} className={direction === d ? `is-on is-${d}` : ""} onClick={() => setDirection(d)}>
                    <Icon d={d === "buy" ? P.up : P.down} />
                    {d === "buy" ? "Buy" : "Sell"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="wk-row2 wk-row--acc">
            <div className="wk-field">
              <div className="wk-labelrow">
                <label htmlFor={ids.acc}>Account size</label>
              </div>
              <div className="wk-affix" data-pre={SYMBOL[currency] ?? currency}>
                <input id={ids.acc} className="wk-input wk-input--pre" inputMode="decimal" autoComplete="off" value={groupDigits(account)} onChange={(ev) => {
                    touched.current.account = true;
                    setAccount(parseLocalized(ev.target.value));
                  }} />
              </div>
            </div>
            <div className="wk-field">
              <div className="wk-labelrow">
                <label htmlFor={ids.risk}>Risk per trade</label>
                <div className="wk-chips" role="group" aria-label="Risk presets">
                  {CHIPS.map((c) => (
                    <button key={c} type="button" className={num(risk) === Number(c) ? "is-on" : ""} aria-pressed={num(risk) === Number(c)} onClick={() => {
                        touched.current.risk = true;
                        setRisk(c);
                      }}>
                      {c}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="wk-affix wk-affix--suf" data-suf="%">
                <input id={ids.risk} className="wk-input wk-input--suf" inputMode="decimal" autoComplete="off" value={risk} onChange={(ev) => {
                  touched.current.risk = true;
                  setRisk(ev.target.value);
                }} aria-invalid={riskError ? true : undefined} aria-describedby={riskError ? `${ids.risk}-msg` : undefined} />
              </div>
              {riskError && (
                <p className="wk-error" id={`${ids.risk}-msg`}>
                  <Icon d={P.alert} />
                  {riskError}
                </p>
              )}
            </div>
          </div>
          {riskHigh && (
            <p className="wk-warn" role="status">
              <Icon d={P.alert} />
              High risk per trade
            </p>
          )}

          <div className="wk-row3">
            <NumInput id={ids.entry} label="Entry" value={entry} onChange={setEntry} placeholder={forex ? "1.08420" : "6042.25"} />
            <NumInput id={ids.stop} label="Stop loss" value={stop} onChange={setStop} error={stopError} />
            <NumInput id={ids.tp} label="Take profit" value={tp} onChange={setTp} error={tpError} placeholder="Optional" />
          </div>

          <details className="wk-adv" open={showAdvanced} onToggle={(ev) => setAdvanced((ev.target as HTMLDetailsElement).open)}>
            <summary>Advanced</summary>
            {forex ? (
              <NumInput
                id={ids.pip}
                label="Pip value per lot (USD)"
                value={pipValue}
                onChange={(v) => {
                  setPipTouched(true);
                  setPipValue(v);
                }}
                hint={autoPip ? "Calculated from the pair. Change it only if your broker differs." : "Cross pair: enter the pip value from your broker."}
              />
            ) : (
              <p className="wk-hint">
                Tick: {inst.step} points = {formatMoney(inst.tickValue ?? 0, "USD")} per contract.
              </p>
            )}
          </details>
        </section>

        <div className="wk-side">
        <aside className="wd-panel wk-result" aria-label="Result" aria-live="polite">
          <h2>Position size</h2>
          {out ? (
            <>
              <p className="wk-big">
                {sizeText} <span>{out.sizeUnit}</span>
              </p>
              {out.size === 0 && (
                <p className="wk-warn">
                  <Icon d={P.alert} />
                  Stop too wide: even one {forex ? "micro lot" : "contract"} exceeds this risk.
                </p>
              )}
              <dl className="wk-list">
                <div>
                  <dt>Risk amount</dt>
                  <dd>
                    {formatMoney(out.actualRisk, currency)}
                  </dd>
                </div>
                <div>
                  <dt>Stop distance</dt>
                  <dd>{forex ? `${formatNumber(out.distance, 1)} pips` : `${formatNumber(Math.abs(e - sl), 2)} points`}</dd>
                </div>
                {rr !== null && (
                  <div>
                    <dt>Risk-reward</dt>
                    <dd>{formatRR(rr)}</dd>
                  </div>
                )}
                {profit !== null && (
                  <div>
                    <dt>Potential profit</dt>
                    <dd>{formatMoney(profit, currency)}</dd>
                  </div>
                )}
              </dl>
              {leverage !== null && leverage > 50 && (
                <p className="wk-warn">
                  <Icon d={P.alert} />
                  High leverage: check your broker&apos;s margin requirements.
                </p>
              )}
              <p className="wk-hint">
                Entry {formatPrice(symbol, e)} · Stop {formatPrice(symbol, sl)}
                {hasTp ? ` · Target ${formatPrice(symbol, tpN)}` : ""}
                {forex && currency !== "USD" ? `. Pip values are in USD, convert if your account is in ${currency}.` : ""}
              </p>
            </>
          ) : (
            <p className="wk-empty">{emptyText}</p>
          )}
          <div className="wk-actions">
            <button type="button" className="wk-btn wk-btn--secondary" disabled={!out} onClick={copy}>
              {copied ? "Copied" : "Copy size"}
            </button>
            <button type="button" className="wk-btn wk-btn--primary" disabled={!out || !hasTp} onClick={addToJournal}>
              Add to journal
            </button>
          </div>
          {out && !hasTp && <p className="wk-hint">Set a take profit to add this trade to your journal.</p>}
        </aside>
        <p className="wk-fine">Spread and commissions are not included.</p>
        </div>
      </div>
    </div>
  );
}

export default function CalculatorPage() {
  return (
    <Suspense>
      <Calculator />
    </Suspense>
  );
}
