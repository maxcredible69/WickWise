"use client";

import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { SelectField, TextField } from "@/components/Field";
import { Alert, Card, CardContent, CardFooter, CardHeader, PageHeader } from "@/components/ui";
import type { Currency } from "@/lib/types";

const TIMEZONES = ["UTC", "Europe/Zurich", "Europe/London", "America/New_York", "America/Chicago", "Asia/Tokyo", "Asia/Singapore", "Australia/Sydney"];

export default function SettingsPage() {
  const store = useStore();
  const s = store.settings;
  const [account, setAccount] = useState(String(s.accountSize));
  const [risk, setRisk] = useState(String(s.defaultRiskPct));
  const [tz, setTz] = useState(s.timezone);
  const [currency, setCurrency] = useState<Currency>(s.currency);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const zones = TIMEZONES.includes(s.timezone) ? TIMEZONES : [s.timezone, ...TIMEZONES];

  function submit(e: FormEvent) {
    e.preventDefault();
    const a = Number(account.replace(",", "."));
    const r = Number(risk.replace(",", "."));
    const next: Record<string, string> = {};
    if (!(a > 0)) next.account = "Enter an account size above 0.";
    if (!(r > 0 && r <= 100)) next.risk = "Enter a risk between 0 and 100 percent.";
    setErrors(next);
    if (Object.keys(next).length) return;
    store.updateSettings({ accountSize: a, defaultRiskPct: r, timezone: tz, currency });
    setSaved(true);
  }

  return (
    <>
      <PageHeader title="Settings" description="Defaults for the risk calculator and how numbers and times are shown." />
      {saved && <Alert variant="success" title="Settings saved" />}
      <form onSubmit={submit} noValidate onChange={() => setSaved(false)} className="ui-stack">
        <Card>
          <CardHeader title="Trading defaults" description="Prefilled in the risk calculator." />
          <CardContent>
            <div className="ui-form-grid">
              <TextField label="Account size" numeric value={account} onChange={(e) => setAccount(e.target.value)} error={errors.account} />
              <TextField label="Default risk per trade (%)" numeric value={risk} onChange={(e) => setRisk(e.target.value)} error={errors.risk} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Preferences" />
          <CardContent>
            <div className="ui-form-grid">
              <SelectField label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="CHF">CHF</option>
                <option value="GBP">GBP</option>
              </SelectField>
              <SelectField label="Time zone" value={tz} onChange={(e) => setTz(e.target.value)}>
                {zones.map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </SelectField>
              <SelectField label="Language" value="en" disabled hint="More languages later.">
                <option value="en">English</option>
              </SelectField>
            </div>
          </CardContent>
          <CardFooter>
            <button type="submit" className="ui-btn">
              Save settings
            </button>
          </CardFooter>
        </Card>
      </form>
    </>
  );
}
