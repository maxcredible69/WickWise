"use client";

import { useId, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { DAILY_CAP, PLAN_LIMITS, type Plan } from "@/lib/types";
import "../../../styles/billing.css";

// What Ultra really adds is a "Deep analysis" mode; the extra depth itself is not built in the mock yet.
const PLANS: Array<{ plan: Plan; lead: string; head?: string; features: string[]; recommended?: boolean }> = [
  {
    plan: "pro",
    lead: "For traders who analyze a few charts a day.",
    features: ["100 analyses per month", "Verdict, levels, zones and reasoning", "Journal with win rate, risk-reward and PnL", "Risk calculator for forex and futures"],
  },
  {
    plan: "ultra",
    lead: "More analyses and a more detailed read of every chart.",
    head: "Everything in Pro, plus:",
    features: ["200 analyses per month", "More detailed reasoning and key zones"],
    recommended: true,
  },
];

const perAnalysis = (plan: Plan) => (Math.round((PLAN_LIMITS[plan].price * 100) / PLAN_LIMITS[plan].monthly) / 100).toFixed(2);
const showDemoNote = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_STRIPE_MODE === "test";

const CHECK = "M5 12.5l4.5 4.5L19 7.5";

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={`wb-qa ${open ? "is-open" : ""}`}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={`${id}-a`} id={`${id}-q`} onClick={() => setOpen((o) => !o)}>
          <span>{q}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </h3>
      <div className="wb-qa__body" id={`${id}-a`} role="region" aria-labelledby={`${id}-q`}>
        <div>
          <p>{a}</p>
        </div>
      </div>
    </div>
  );
}

export default function BillingPage() {
  const store = useStore();
  const [busy, setBusy] = useState<Plan | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lock = useRef(false); // blocks double clicks before React re-renders
  const sub = store.subscription;
  const active = sub?.status === "active";
  const current = active ? sub!.plan : null;
  const usedPct = store.limit > 0 ? (store.usage.month / store.limit) * 100 : 0;
  const lowOnPro = current === "pro" && usedPct >= 80;
  const resetDate = sub ? formatDate(sub.periodEnd) : null;

  async function choose(plan: Plan) {
    if (lock.current) return;
    lock.current = true;
    setBusy(plan);
    setNotice(null);
    try {
      if (!current) {
        await store.choosePlan(plan); // Stripe Checkout in the real app
        setNotice(`${PLAN_LIMITS[plan].label} is active. You can analyze charts now.`);
      } else {
        const r = await store.changePlan(plan);
        setNotice(r === "upgraded" ? `Upgraded to ${PLAN_LIMITS[plan].label}.` : `Switch to ${PLAN_LIMITS[plan].label} scheduled for ${resetDate}.`);
      }
    } finally {
      setBusy(null);
      lock.current = false;
    }
  }

  function action(plan: Plan): { label: string; disabled: boolean; secondary: boolean; note?: string } {
    const name = PLAN_LIMITS[plan].label;
    if (!current) return { label: `Subscribe to ${name}`, disabled: false, secondary: plan === "pro" };
    if (current === plan) return { label: "Current plan", disabled: true, secondary: true };
    if (plan === "ultra") return { label: "Upgrade to Ultra", disabled: false, secondary: false, note: "Takes effect immediately. You only pay the difference for this month." };
    if (sub?.pendingPlan === "pro") return { label: "Switch scheduled", disabled: true, secondary: true, note: `Takes effect on ${resetDate}.` };
    return { label: "Switch to Pro", disabled: false, secondary: true, note: "Takes effect at the end of your billing period." };
  }

  const faq = [
    { q: "What counts as an analysis?", a: "Each chart you upload and analyze counts once. Opening past results is free." },
    { q: "When do limits reset?", a: `Monthly limits reset with your billing date. There is also a fair-use cap of ${DAILY_CAP} per day.` },
    { q: "Can I cancel?", a: "Yes, any time in the billing portal. You keep access until the end of the paid month." },
    { q: "What if I use all my analyses?", a: `Upgrade any time or wait until your limit resets on ${resetDate ?? "your billing date"}. Past results stay available.` },
  ];

  return (
    <div className="wb">
      <header className="wd-head">
        <div>
          <h1>Your plan</h1>
          <p>Two plans, billed monthly. Cancel any time.</p>
        </div>
      </header>

      {notice && (
        <p className="wb-notice" role="status">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={CHECK} />
          </svg>
          {notice}
        </p>
      )}

      {sub && active ? (
        <section className="wd-panel wb-status" aria-label="Your subscription">
          <div className="wb-status__plan">
            <div className="wb-status__name">
              <b>{PLAN_LIMITS[sub.plan].label}</b>
              <span className="wb-pill wb-pill--ok">Active</span>
            </div>
            <p>
              Renews {resetDate}
              {sub.pendingPlan ? `, then switches to ${PLAN_LIMITS[sub.pendingPlan].label}` : ""}
            </p>
          </div>
          <div className="wb-status__usage">
            <div>
              <span>Analyses this month</span>
              <b>
                {store.usage.month} / {store.limit}
              </b>
            </div>
            <div className="wb-bar" role="progressbar" aria-valuemin={0} aria-valuemax={store.limit} aria-valuenow={store.usage.month} aria-label="Analyses used this month">
              <span style={{ width: `${Math.min(100, usedPct)}%` }} />
            </div>
            {lowOnPro && (
              <p className="wb-low">
                Running low? Ultra includes 200 analyses. <a href="#plan-ultra">Upgrade to Ultra</a>
              </p>
            )}
          </div>
          <button type="button" className="wb-btn wb-btn--secondary" onClick={() => alert("Demo: this opens the Stripe customer portal for plan, invoices and cancellation.")}>
            Manage billing
          </button>
        </section>
      ) : sub ? (
        <section className="wd-panel wb-status" aria-label="Your subscription">
          <div className="wb-status__plan">
            <div className="wb-status__name">
              <b>{PLAN_LIMITS[sub.plan].label}</b>
              <span className={`wb-pill ${sub.status === "past_due" ? "wb-pill--warn" : ""}`}>{sub.status === "past_due" ? "Past due" : "Canceled"}</span>
            </div>
            <p>{sub.status === "canceled" ? `Access ends ${resetDate}.` : "Update your card in the billing portal."}</p>
          </div>
        </section>
      ) : (
        <p className="wb-choose">Choose a plan to start analyzing.</p>
      )}

      <div className="wb-plans">
        {PLANS.map((p) => {
          const a = action(p.plan);
          const label = PLAN_LIMITS[p.plan].label;
          const isBusy = busy === p.plan;
          return (
            <section key={p.plan} className={`wd-panel wb-plan ${p.recommended ? "is-rec" : ""}`} aria-labelledby={`plan-${p.plan}-name`}>
              <div className="wb-plan__top">
                <h2 id={`plan-${p.plan}-name`}>{label}</h2>
                {p.recommended && <span className="wb-pill wb-pill--rec">Recommended</span>}
              </div>
              <p className="wb-plan__lead">{p.lead}</p>
              <p className="wb-price">
                <strong>${PLAN_LIMITS[p.plan].price}</strong> <span>per month</span>
              </p>
              {p.recommended && <p className="wb-per">${perAnalysis(p.plan)} per analysis</p>}
              <hr />
              {p.head && <p className="wb-head">{p.head}</p>}
              <ul className="wb-list">
                {p.features.map((f) => (
                  <li key={f}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d={CHECK} />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <div className="wb-plan__cta">
                <button id={`plan-${p.plan}`} type="button" className={`wb-btn ${a.secondary ? "wb-btn--secondary" : "wb-btn--primary"}`} disabled={a.disabled || !!busy} aria-busy={isBusy} onClick={() => choose(p.plan)}>
                  {isBusy && <span className="wb-spin" aria-hidden="true" />}
                  {isBusy ? "Processing" : a.label}
                </button>
                {a.note && <p className="wb-note">{a.note}</p>}
              </div>
            </section>
          );
        })}
      </div>

      <section className="wb-faq" aria-labelledby="wb-faq-title">
        <h2 id="wb-faq-title">Questions</h2>
        <div className="wd-panel wb-faqcard">
          {faq.map((f) => (
            <FaqItem key={f.q} q={f.q} a={f.a} />
          ))}
        </div>
      </section>

      <p className="wb-fine">
        Payments by Stripe. Prices in USD.
        {showDemoNote ? " Demo mode: no payment is taken." : ""}
      </p>
    </div>
  );
}
