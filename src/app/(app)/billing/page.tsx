"use client";

import { useId, useRef, useState } from "react";
import { Dialog } from "@/components/Dialog";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { PLAN_LIMITS, type Plan } from "@/lib/types";
import { PLAN_CONFIG, perAnalysis } from "@/lib/plans";
import "../../../styles/billing.css";

const PLANS = PLAN_CONFIG;

const showTestNote = process.env.NODE_ENV === "development";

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
  /** A pending plan change that the user has to confirm. `amount` is what an upgrade costs today; null for a downgrade (nothing is charged). */
  const [confirm, setConfirm] = useState<{ plan: Plan; amount: number | null } | null>(null);
  const lock = useRef(false); // blocks double clicks before React re-renders
  const sub = store.subscription;
  const active = sub?.status === "active";
  const current = active ? sub!.plan : null;
  const usedPct = store.limit > 0 ? (store.usage.month / store.limit) * 100 : 0;
  const nextPlan: Plan | null = current === "standard" ? "pro" : current === "pro" ? "ultra" : null;
  const lowOnPlan = !!nextPlan && usedPct >= 80;
  const resetDate = sub ? formatDate(sub.periodEnd) : null;

  async function choose(plan: Plan, confirmed = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(plan);
    setNotice(null);
    try {
      if (!current) {
        await store.choosePlan(plan, "/billing", "/welcome"); // Stripe Checkout: the page navigates away; a new subscriber lands on the welcome page
      } else {
        if (plan === current) {
          // Keep the current plan: cancels a scheduled switch. Nothing is charged, so no confirmation is needed.
          const pending = sub?.pendingPlan;
          await store.changePlan(plan);
          setNotice(`Your switch${pending ? ` to ${PLAN_LIMITS[pending].label}` : ""} is cancelled. You stay on ${PLAN_LIMITS[plan].label}.`);
          return;
        }
        if (!confirmed) {
          // Every plan change is confirmed first. An upgrade charges the saved card at once, so the exact amount is shown.
          const up = PLAN_LIMITS[plan].monthly > PLAN_LIMITS[current].monthly;
          setConfirm({ plan, amount: up ? await store.previewUpgrade(plan) : null });
          return;
        }
        const r = await store.changePlan(plan);
        setNotice(r === "upgraded" ? `Upgraded to ${PLAN_LIMITS[plan].label}.` : `Switch to ${PLAN_LIMITS[plan].label} scheduled for ${resetDate}.`);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setNotice(msg.startsWith("The payment did not go through") ? msg : "Something went wrong with the payment provider. You have not been charged. Please try again.");
    } finally {
      setBusy(null);
      lock.current = false;
    }
  }

  function action(plan: Plan): { label: string; disabled: boolean; secondary: boolean; note?: string } {
    const name = PLAN_LIMITS[plan].label;
    if (!current) return { label: `Subscribe to ${name}`, disabled: false, secondary: plan === "pro" };
    if (current === plan) {
      if (sub?.pendingPlan) return { label: `Keep ${name}`, disabled: false, secondary: false, note: `Cancels your switch to ${PLAN_LIMITS[sub.pendingPlan].label} on ${resetDate}.` };
      return { label: "Current plan", disabled: true, secondary: true };
    }
    if (PLAN_LIMITS[plan].monthly > PLAN_LIMITS[current].monthly) return { label: `Upgrade to ${name}`, disabled: false, secondary: false, note: "Takes effect immediately. You pay the full price today and your billing period restarts today." };
    if (sub?.pendingPlan === plan) return { label: "Switch scheduled", disabled: true, secondary: true, note: `Takes effect on ${resetDate}.` };
    return { label: `Switch to ${name}`, disabled: false, secondary: true, note: "Takes effect at the end of your billing period." };
  }

  const faq = [
    { q: "What counts as an analysis?", a: "Each chart you upload and analyze counts once. Opening past results is free." },
    { q: "When do limits reset?", a: `Monthly limits reset with your billing date. You can run one analysis per minute.` },
    { q: "Can I cancel?", a: "Yes, any time in the billing portal. You keep access until the end of the paid month." },
    { q: "What if I use all my analyses?", a: `Upgrade any time or wait until your limit resets on ${resetDate ?? "your billing date"}. Past results stay available.` },
  ];

  return (
    <div className="wb">
      <header className="wd-head">
        <div>
          <h1>Your plan</h1>
          <p>Three plans, billed monthly. Cancel any time.</p>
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

      <Dialog open={!!confirm} onClose={() => setConfirm(null)} title={confirm ? (confirm.amount === null ? `Switch to ${PLAN_LIMITS[confirm.plan].label}?` : `Upgrade to ${PLAN_LIMITS[confirm.plan].label}?`) : ""}>
        {confirm && current && (
          <>
            {confirm.amount === null ? (
              <p>
                You keep {PLAN_LIMITS[current].label} until <b>{resetDate}</b>. Nothing is charged now. From then on you have {PLAN_LIMITS[confirm.plan].monthly} analyses a month for ${PLAN_LIMITS[confirm.plan].price} a month. You can change your mind until then.
              </p>
            ) : (
              <p>
                You pay <b>${confirm.amount.toFixed(2)}</b> today. Your new billing period starts today, then it is ${PLAN_LIMITS[confirm.plan].price} a month. There is no credit for the time left on your {PLAN_LIMITS[current].label} plan.
              </p>
            )}
            <div className="wb-confirm__btns">
              <button
                type="button"
                className="wb-btn wb-btn--primary"
                disabled={!!busy}
                onClick={() => {
                  const plan = confirm.plan;
                  setConfirm(null);
                  choose(plan, true);
                }}
              >
                {confirm.amount === null ? `Switch to ${PLAN_LIMITS[confirm.plan].label}` : `Pay $${confirm.amount.toFixed(2)} and upgrade`}
              </button>
              <button type="button" className="wb-btn wb-btn--secondary" onClick={() => setConfirm(null)}>
                Cancel
              </button>
            </div>
          </>
        )}
      </Dialog>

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
            {lowOnPlan && nextPlan && (
              <p className="wb-low">
                Running low? {PLAN_LIMITS[nextPlan].label} includes {PLAN_LIMITS[nextPlan].monthly} analyses. <a href={`#plan-${nextPlan}`}>Upgrade to {PLAN_LIMITS[nextPlan].label}</a>
              </p>
            )}
          </div>
          <button type="button" className="wb-btn wb-btn--secondary" onClick={() => store.openBillingPortal().catch(() => setNotice("Could not open the billing portal. Try again in a moment."))}>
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
        {showTestNote ? " Test mode: no real payment is taken." : ""}
      </p>
    </div>
  );
}
