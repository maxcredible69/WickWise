"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { INSTRUMENTS, findInstrument } from "@/lib/instruments";
import { calculatePosition, defaultPipValueUsd } from "@/lib/risk";
import { formatMoney, formatNumber, formatPrice } from "@/lib/format";
import { SelectField, TextField } from "@/components/Field";
import { StatRow } from "@/components/StatRow";
import { Icon } from "@/components/Icon";

const num = (v: string) => (v.trim() === "" ? NaN : Number(v.replace(",", ".")));

function Calculator() {
  const store = useStore();
  const params = useSearchParams();
  const analysis = store.analyses.find((a) => a.id === params.get("analysis"));

  const [symbol, setSymbol] = useState(findInstrument(analysis?.pair ?? "")?.symbol ?? "EURUSD");
  const [account, setAccount] = useState(String(store.settings.accountSize));
  const [risk, setRisk] = useState(String(store.settings.defaultRiskPct));
  const [entry, setEntry] = useState(analysis?.entry?.toString() ?? "");
  const [stop, setStop] = useState(analysis?.stopLoss?.toString() ?? "");
  const [pipValue, setPipValue] = useState("");
  const [pipTouched, setPipTouched] = useState(false);

  const inst = findInstrument(symbol)!;
  const autoPip = useMemo(() => defaultPipValueUsd(inst, num(entry)), [inst, entry]);
  const currency = store.settings.currency;

  // Keep the pip value in sync with the pair unless the user typed their own.
  useEffect(() => {
    if (!pipTouched) setPipValue(autoPip ? autoPip.toFixed(2) : "");
  }, [autoPip, pipTouched]);

  const out = calculatePosition({
    accountSize: num(account),
    riskPct: num(risk),
    entry: num(entry),
    stopLoss: num(stop),
    instrument: inst,
    pipValuePerLot: num(pipValue),
  });

  const riskHigh = num(risk) > 2;
  const needsPip = inst.kind === "forex" && !(num(pipValue) > 0);

  return (
    <>
      <div className="ww-pagehead">
        <div>
          <h1 className="headline">Risk calculator</h1>
          <p className="body ww-muted">Position size from account size, risk and stop distance. Forex and futures.</p>
        </div>
      </div>

      {analysis && (
        <p className="ww-notice body-sm">
          <Icon name="check" /> Prefilled from your {analysis.pair} analysis.
        </p>
      )}

      <div className="ww-analyze-layout ww-section">
        <div className="ww-form-grid">
          <SelectField
            label="Instrument"
            value={symbol}
            onChange={(e) => {
              setSymbol(e.target.value);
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
          </SelectField>
          <TextField label={`Account size (${currency})`} numeric value={account} onChange={(e) => setAccount(e.target.value)} hint="Default from settings." />
          <TextField
            label="Risk per trade (%)"
            numeric
            value={risk}
            onChange={(e) => setRisk(e.target.value)}
            hint={riskHigh ? undefined : "Default from settings."}
            error={!(num(risk) > 0) && risk !== "" ? "Enter a percentage above 0." : null}
          />
          <TextField label="Entry" numeric value={entry} onChange={(e) => setEntry(e.target.value)} placeholder={inst.kind === "forex" ? "1.08420" : "6042.25"} />
          <TextField label="Stop loss" numeric value={stop} onChange={(e) => setStop(e.target.value)} />
          {inst.kind === "forex" ? (
            <TextField
              label="Pip value per lot (USD)"
              numeric
              value={pipValue}
              onChange={(e) => {
                setPipTouched(true);
                setPipValue(e.target.value);
              }}
              hint={autoPip ? "Calculated from the pair. Edit if your broker differs." : "Cross pair: enter the pip value from your broker."}
            />
          ) : (
            <div className="ww-field">
              <span className="label">Tick</span>
              <p className="body-sm ww-muted ww-num" style={{ paddingTop: "var(--space-2)" }}>
                {inst.step} points = {formatMoney(inst.tickValue ?? 0, "USD")} per contract
              </p>
            </div>
          )}
        </div>

        <aside className="ww-stack" aria-live="polite">
          <h2 className="title">Position size</h2>
          {out ? (
            <>
              <p className="verdict ww-num" style={{ fontSize: 48, lineHeight: "52px" }}>
                {inst.kind === "forex" ? formatNumber(out.size, 2) : out.size}{" "}
                <span className="title ww-muted">{out.sizeUnit}</span>
              </p>
              <StatRow
                items={[
                  { label: "Risk amount", value: formatMoney(out.riskAmount, currency) },
                  { label: "Stop distance", value: `${formatNumber(out.distance, inst.kind === "forex" ? 1 : 0)} ${out.distanceUnit}` },
                  { label: "Actual risk", value: formatMoney(out.actualRisk, currency), note: "After rounding down the size" },
                ]}
              />
              {out.size === 0 && (
                <p className="ww-notice ww-notice--caution body-sm">
                  <Icon name="warning" /> The stop is too wide for this risk. Even one {inst.kind === "forex" ? "micro lot" : "contract"} exceeds it.
                </p>
              )}
              {inst.kind === "forex" && currency !== "USD" && (
                <p className="caption ww-subtle">Pip values are in USD. Convert if your account is in {currency}.</p>
              )}
            </>
          ) : (
            <p className="body ww-muted">
              {needsPip ? "Enter the pip value per lot to calculate." : "Enter account size, risk, entry and stop loss to see the size."}
            </p>
          )}
          {riskHigh && (
            <p className="ww-notice ww-notice--caution body-sm">
              <Icon name="warning" /> Risking more than 2% per trade is aggressive.
            </p>
          )}
          {num(entry) > 0 && num(stop) > 0 && (
            <p className="caption ww-subtle ww-num">
              Entry {formatPrice(symbol, num(entry))}, stop {formatPrice(symbol, num(stop))}.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}

export default function CalculatorPage() {
  return (
    <Suspense>
      <Calculator />
    </Suspense>
  );
}
