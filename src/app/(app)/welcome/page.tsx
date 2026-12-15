"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { PLAN_LIMITS } from "@/lib/types";
import "../../../styles/welcome.css";

/** Where a new subscriber lands after Stripe Checkout. The store waits for the plan to turn active (the webhook can take a moment). */
export default function WelcomePage() {
  const store = useStore();
  const sub = store.subscription;
  const active = sub?.status === "active";

  // The store removes ?checkout=success at once and keeps polling for up to about 20 seconds, so a missing plan is not an error yet.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setWaited(true), 20_000);
    return () => window.clearTimeout(t);
  }, []);

  if (!active || !sub) {
    return (
      <div className="ww-welcome">
        <header className="wd-head">
          <div>
            <h1>{waited ? "No active plan yet" : "Setting up your plan"}</h1>
            <p>{waited ? "If you just paid, it can take a minute. Check Billing, or choose a plan." : "This takes a few seconds."}</p>
          </div>
          {waited && (
            <Link href="/billing" className="wd-btn">
              Go to billing
            </Link>
          )}
        </header>
      </div>
    );
  }

  const plan = PLAN_LIMITS[sub.plan];
  return (
    <div className="ww-welcome">
      <header className="wd-head">
        <div>
          <h1>You are in. {plan.label} is active.</h1>
          <p>
            {plan.monthly} analyses per month. A good way to start takes three steps.
          </p>
        </div>
        <Link href="/analyze" className="wd-btn">
          Analyze your first chart
        </Link>
      </header>

      <ol className="ww-welcome__steps">
        <li>
          <h2>Upload a chart screenshot</h2>
          <p>
            Wickwise reads the pair and timeframe on its own and returns BUY, SELL or NO TRADE with levels and reasons. <Link href="/analyze">Analyze chart</Link>
          </p>
        </li>
        <li>
          <h2>Set your account size and risk</h2>
          <p>
            The risk calculator uses them for every position size. <Link href="/settings">Open settings</Link>
          </p>
        </li>
        <li>
          <h2>Log what you take</h2>
          <p>
            Add an analysis to your journal in one click and mark the result later. Your win rate and equity curve come from your own entries. <Link href="/journal">Open journal</Link>
          </p>
        </li>
      </ol>
      <p className="ww-welcome__note">Not financial advice.</p>
    </div>
  );
}
