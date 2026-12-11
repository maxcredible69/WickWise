"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { INSTRUMENTS, findInstrument } from "@/lib/instruments";
import { calculatePosition, defaultPipValueUsd } from "@/lib/risk";
import { formatMoney, formatNumber, formatPrice } from "@/lib/format";
import { SelectField, TextField } from "@/components/Field";
import { Alert, Card, CardContent, CardHeader, PageHeader } from "@/components/ui";

const num = (v: string) => (v.trim() === "" ? NaN : Number(v.replace(",", ".")));

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderTop: "1px solid var(--ui-border)" }}>
      <span className="ui-muted">{label}</span>
      <span className="ui-num ui-medium">{value}</span>
    </div>
  );
}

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
      <PageHeader title="Risk calculator" description="Position size from account size, risk and stop distance. Forex and futures." />

      {analysis && (
        <Alert variant="success" title={`Prefilled from your ${analysis.pair} analysis`}>
          Entry and stop loss come from the analysis. Adjust them if your fill differs.
        </Alert>
      )}

      <div className="ui-grid-main">
        <Card>
          <CardHeader title="Inputs" description="Account size and risk default to your settings." />
          <CardContent>
            <div className="ui-form-grid">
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
              <TextField label={`Account size (${currency})`} numeric value={account} onChange={(e) => setAccount(e.target.value)} />
              <TextField
                label="Risk per trade (%)"
                numeric
                value={risk}
                onChange={(e) => setRisk(e.target.value)}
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
                <div className="ui-field">
                  <span className="ui-label">Tick</span>
                  <p className="ui-muted ui-num" style={{ paddingTop: 8 }}>
                    {inst.step} pts = {formatMoney(inst.tickValue ?? 0, "USD")} per contract
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="Position size" description={inst.name} />
          <CardContent aria-live="polite">
            {out ? (
              <>
                <p className="ui-num" style={{ fontSize: 40, lineHeight: "44px", fontWeight: 700, letterSpacing: "-0.03em" }}>
                  {inst.kind === "forex" ? formatNumber(out.size, 2) : out.size} <span className="ui-h2 ui-muted">{out.sizeUnit}</span>
                </p>
                <div style={{ marginTop: 16 }}>
                  <Row label="Risk amount" value={formatMoney(out.riskAmount, currency)} />
                  <Row label="Stop distance" value={`${formatNumber(out.distance, inst.kind === "forex" ? 1 : 0)} ${out.distanceUnit}`} />
                  <Row label="Actual risk (rounded down)" value={formatMoney(out.actualRisk, currency)} />
                  {num(entry) > 0 && num(stop) > 0 && <Row label="Entry / stop" value={`${formatPrice(symbol, num(entry))} / ${formatPrice(symbol, num(stop))}`} />}
                </div>
                {out.size === 0 && (
                  <div style={{ marginTop: 16 }}>
                    <Alert variant="warn" title="Stop too wide">
                      Even one {inst.kind === "forex" ? "micro lot" : "contract"} exceeds this risk.
                    </Alert>
                  </div>
                )}
                {inst.kind === "forex" && currency !== "USD" && (
                  <p className="ui-xs ui-muted" style={{ marginTop: 12 }}>
                    Pip values are in USD. Convert if your account is in {currency}.
                  </p>
                )}
              </>
            ) : (
              <p className="ui-muted">{needsPip ? "Enter the pip value per lot to calculate." : "Enter account size, risk, entry and stop loss."}</p>
            )}
            {riskHigh && (
              <div style={{ marginTop: 16 }}>
                <Alert variant="warn" title="High risk">
                  Risking more than 2% per trade is aggressive.
                </Alert>
              </div>
            )}
          </CardContent>
        </Card>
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
