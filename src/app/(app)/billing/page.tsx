"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { DAILY_CAP, PLAN_LIMITS, type Plan } from "@/lib/types";
import { PlanCards } from "@/components/PlanCards";
import { Alert, Badge, Card, Progress } from "@/components/ui";

const FAQ = [
  { q: "What counts as an analysis?", a: "Each chart you upload and analyze counts once. Opening past results is free." },
  { q: "When do limits reset?", a: `Monthly limits reset with your billing date. There is also a fair-use cap of ${DAILY_CAP} per day.` },
  { q: "Can I cancel?", a: "Yes, any time in the billing portal. You keep access until the end of the paid month." },
];

export default function BillingPage() {
  const store = useStore();
  const [busy, setBusy] = useState<Plan | null>(null);
  const [done, setDone] = useState(false);
  const sub = store.subscription;
  const active = sub?.status === "active";

  async function choose(plan: Plan) {
    setBusy(plan);
    await store.choosePlan(plan); // Stripe Checkout in the real app
    setBusy(null);
    setDone(true);
  }

  return (
    <div className="ui-billing">
      <div className="ui-billing__head">
        <h1>{active ? "Your plan" : "Choose your plan"}</h1>
        <p>Two plans, billed monthly. Both include the journal, stats and risk calculator. Cancel any time.</p>
      </div>

      {done && (
        <div className="ui-current">
          <Alert variant="success" title="Plan active">
            You can analyze charts now.
          </Alert>
        </div>
      )}

      {sub && (
        <Card className="ui-current">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 24, padding: 24 }}>
            <div style={{ flex: "1 1 200px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span className="ui-semibold">{PLAN_LIMITS[sub.plan].label}</span>
                <Badge variant={active ? "buy" : sub.status === "past_due" ? "warn" : "secondary"}>
                  {active ? "Active" : sub.status === "past_due" ? "Past due" : "Canceled"}
                </Badge>
              </div>
              <p className="ui-muted" style={{ marginTop: 4 }}>
                {active ? `Renews ${formatDate(sub.periodEnd)}` : sub.status === "canceled" ? `Access ends ${formatDate(sub.periodEnd)}` : "Update your card in the billing portal."}
              </p>
            </div>
            <div style={{ flex: "1 1 220px" }} className="ui-stack-sm">
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="ui-muted">Analyses this month</span>
                <span className="ui-num ui-medium">
                  {store.usage.month} / {store.limit}
                </span>
              </div>
              <Progress small value={store.usage.month} max={store.limit} label="Analyses used this month" />
            </div>
            <button type="button" className="ui-btn ui-btn--outline" onClick={() => alert("Demo: this opens the Stripe customer portal for plan, invoices and cancellation.")}>
              Manage billing <ExternalLink />
            </button>
          </div>
        </Card>
      )}

      <PlanCards onChoose={choose} busy={busy} current={active ? sub!.plan : null} />

      <div className="ui-faq">
        {FAQ.map((f) => (
          <div key={f.q}>
            <h3>{f.q}</h3>
            <p>{f.a}</p>
          </div>
        ))}
      </div>

      <p className="ui-xs ui-muted">Payments by Stripe. Prices in USD. Demo mode: no payment is taken.</p>
    </div>
  );
}
