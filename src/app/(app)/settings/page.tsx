"use client";

import { useId, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { INSTRUMENTS } from "@/lib/instruments";
import { groupDigits, parseLocalized } from "@/lib/format";
import { DARK_ENABLED, useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/Toast";
import { useUnsavedGuard } from "@/lib/use-unsaved";
import type { Currency, NumberFormat, ThemePref } from "@/lib/types";
import "../../../styles/calculator.css";
import "../../../styles/settings.css";

const TIMEZONES = ["UTC", "Europe/Zurich", "Europe/London", "America/New_York", "America/Chicago", "Asia/Tokyo", "Asia/Singapore", "Australia/Sydney"];
const THEMES: Array<{ id: ThemePref; label: string }> = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "system", label: "System" },
];
const NUMBER_FORMATS: Array<{ id: NumberFormat; label: string }> = [
  { id: "en", label: "1,234.56" },
  { id: "ch", label: "1’234.56" },
  { id: "de", label: "1.234,56" },
];
const ALERT = "M12 8v5M12 16.5h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z";

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string | null; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="wk-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p className="wk-error" id={`${id}-msg`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={ALERT} />
          </svg>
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

export default function SettingsPage() {
  const store = useStore();
  const toast = useToast();
  const { pref, setPref } = useTheme();
  const s = store.settings;
  const ids = { acc: useId(), risk: useId(), inst: useId(), cur: useId(), tz: useId(), nf: useId() };

  const [account, setAccount] = useState(String(s.accountSize));
  const [risk, setRisk] = useState(String(s.defaultRiskPct));
  const [instrument, setInstrument] = useState(s.defaultInstrument);
  const [currency, setCurrency] = useState<Currency>(s.currency);
  const [tz, setTz] = useState(s.timezone);
  const [timeFormat, setTimeFormat] = useState(s.timeFormat);
  const [numberFormat, setNumberFormat] = useState<NumberFormat>(s.numberFormat);
  const [errors, setErrors] = useState<{ account?: string; risk?: string }>({});

  const zones = TIMEZONES.includes(s.timezone) ? TIMEZONES : [s.timezone, ...TIMEZONES];
  const riskNum = Number(risk.replace(",", "."));
  const dirty =
    Number(account) !== s.accountSize || riskNum !== s.defaultRiskPct || instrument !== s.defaultInstrument || currency !== s.currency || tz !== s.timezone || timeFormat !== s.timeFormat || numberFormat !== s.numberFormat;
  useUnsavedGuard(dirty);

  function save() {
    const a = Number(account);
    const next: typeof errors = {};
    if (!(a > 0)) next.account = "Enter an account size above 0.";
    if (!(riskNum >= 0.01 && riskNum <= 10)) next.risk = "Enter a risk between 0.01 and 10 percent.";
    setErrors(next);
    if (next.account || next.risk) return;
    store.updateSettings({ accountSize: a, defaultRiskPct: riskNum, defaultInstrument: instrument, currency, timezone: tz, timeFormat, numberFormat });
    toast("Settings saved");
  }

  return (
    <div className="ws">
      <header className="wd-head">
        <div>
          <h1>Settings</h1>
          <p>Defaults for the risk calculator and how numbers and times are shown.</p>
        </div>
      </header>

      <section className="wd-panel ws-card" aria-labelledby="ws-appearance">
        <h2 id="ws-appearance">Appearance</h2>
        <p className="ws-sub">Saved as soon as you choose.</p>
        <div className="wk-seg ws-seg" role="radiogroup" aria-label="Theme">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={pref === t.id}
              className={pref === t.id ? "is-on" : ""}
              disabled={t.id === "dark" && !DARK_ENABLED}
              title={t.id === "dark" && !DARK_ENABLED ? "Coming soon" : undefined}
              aria-label={t.id === "dark" && !DARK_ENABLED ? "Dark (coming soon)" : undefined}
              onClick={() => setPref(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <form
        className="ws-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <section className="wd-panel ws-card" aria-labelledby="ws-trading">
          <h2 id="ws-trading">Trading defaults</h2>
          <p className="ws-sub">Prefilled in the risk calculator.</p>
          <div className="ws-grid">
            <Field id={ids.acc} label="Account size" error={errors.account}>
              <div className="wk-affix" data-pre="$">
                <input id={ids.acc} className="wk-input wk-input--pre" inputMode="decimal" autoComplete="off" value={groupDigits(account)} onChange={(e) => setAccount(parseLocalized(e.target.value))} aria-invalid={errors.account ? true : undefined} aria-describedby={errors.account ? `${ids.acc}-msg` : undefined} />
              </div>
            </Field>
            <Field id={ids.risk} label="Default risk per trade" error={errors.risk}>
              <div className="wk-affix wk-affix--suf" data-suf="%">
                <input id={ids.risk} className="wk-input wk-input--suf" inputMode="decimal" autoComplete="off" value={risk} onChange={(e) => setRisk(e.target.value)} aria-invalid={errors.risk ? true : undefined} aria-describedby={errors.risk ? `${ids.risk}-msg` : undefined} />
              </div>
            </Field>
            <Field id={ids.inst} label="Default instrument">
              <select id={ids.inst} className="wk-input wk-select" value={instrument} onChange={(e) => setInstrument(e.target.value)}>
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
          </div>
        </section>

        <section className="wd-panel ws-card" aria-labelledby="ws-regional">
          <h2 id="ws-regional">Regional</h2>
          <p className="ws-sub">Applies to the journal, history and calculator.</p>
          <div className="ws-grid">
            <Field id={ids.cur} label="Currency">
              <select id={ids.cur} className="wk-input wk-select" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                {(["USD", "EUR", "CHF", "GBP"] as const).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field id={ids.tz} label="Time zone">
              <select id={ids.tz} className="wk-input wk-select" value={tz} onChange={(e) => setTz(e.target.value)}>
                {zones.map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
            </Field>
            <div className="wk-field">
              <span className="wk-lbl" id="ws-tf">
                Time format
              </span>
              <div className="wk-seg ws-seg ws-seg2" role="radiogroup" aria-labelledby="ws-tf">
                {(["24h", "12h"] as const).map((f) => (
                  <button key={f} type="button" role="radio" aria-checked={timeFormat === f} className={timeFormat === f ? "is-on" : ""} onClick={() => setTimeFormat(f)}>
                    {f === "24h" ? "24-hour" : "12-hour"}
                  </button>
                ))}
              </div>
            </div>
            <Field id={ids.nf} label="Number format">
              <select id={ids.nf} className="wk-input wk-select" value={numberFormat} onChange={(e) => setNumberFormat(e.target.value as NumberFormat)}>
                {NUMBER_FORMATS.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        <div className="ws-save">
          <button type="submit" className="wk-btn wk-btn--primary" disabled={!dirty}>
            Save settings
          </button>
          {dirty && <span className="ws-dirty">Unsaved changes</span>}
        </div>
      </form>
    </div>
  );
}
