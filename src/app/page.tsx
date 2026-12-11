"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PublicShell } from "@/components/PublicShell";
import { PricingTiers } from "@/components/PricingTiers";
import { CandleArt } from "@/components/CandleArt";
import { Icon } from "@/components/Icon";

export default function LandingPage() {
  const router = useRouter();
  return (
    <PublicShell>
      <section className="ww-hero">
        <div>
          <h1 className="display">Read the chart.</h1>
          <p className="subtitle ww-hero__lead">
            Upload a chart screenshot and get Buy, Sell or No trade with confidence, entry, stop loss, take profits and the reasons behind
            them.
          </p>
          <div className="ww-hero__cta">
            <Link href="/signup" className="ww-button ww-button--primary ww-button--lg label">
              Get started
            </Link>
            <Link href="#pricing" className="ww-button ww-button--secondary ww-button--lg label">
              See pricing
            </Link>
          </div>
          <p className="caption ww-muted" style={{ marginTop: "var(--space-4)" }}>
            Not financial advice. Trading involves risk of loss.
          </p>
        </div>
        <CandleArt />
      </section>

      <section className="ww-marketing-section" aria-labelledby="how">
        <h2 id="how" className="headline">
          How it works
        </h2>
        <p className="subtitle">Three steps from screenshot to a sized position.</p>
        <ol className="ww-steps">
          <li>
            <h3 className="title">Upload a chart</h3>
            <p className="body">Any timeframe, any broker. Wickwise reads the pair and timeframe from the image.</p>
          </li>
          <li>
            <h3 className="title">Get a verdict</h3>
            <p className="body">BUY, SELL or NO TRADE with levels, key zones and the condition that invalidates the setup.</p>
          </li>
          <li>
            <h3 className="title">Size and journal</h3>
            <p className="body">Size the position for forex or futures, then track the trade in your journal.</p>
          </li>
        </ol>
      </section>

      <section className="ww-marketing-section" aria-labelledby="verdicts">
        <h2 id="verdicts" className="headline">
          No forced calls
        </h2>
        <p className="subtitle">When the chart shows no clean setup, the answer is NO TRADE.</p>
        <dl className="ww-stats">
          <div className="ww-stat">
            <dt className="verdict ww-dir ww-dir--buy" style={{ fontSize: 32, lineHeight: "40px" }}>
              <Icon name="up" /> BUY
            </dt>
            <dd className="body-sm ww-muted">A long setup with entry, stop and two targets.</dd>
          </div>
          <div className="ww-stat">
            <dt className="verdict ww-dir ww-dir--sell" style={{ fontSize: 32, lineHeight: "40px" }}>
              <Icon name="down" /> SELL
            </dt>
            <dd className="body-sm ww-muted">A short setup with entry, stop and two targets.</dd>
          </div>
          <div className="ww-stat">
            <dt className="verdict ww-dir ww-muted" style={{ fontSize: 32, lineHeight: "40px" }}>
              <Icon name="minus" /> NO TRADE
            </dt>
            <dd className="body-sm ww-muted">No clean setup. Wait for structure to form.</dd>
          </div>
        </dl>
      </section>

      <section id="pricing" className="ww-marketing-section" aria-labelledby="pricing-h">
        <h2 id="pricing-h" className="headline">
          Pricing
        </h2>
        <p className="subtitle">Two plans, billed monthly. Cancel any time in the billing portal.</p>
        <PricingTiers onChoose={(plan) => router.push(`/signup?plan=${plan}`)} />
      </section>
    </PublicShell>
  );
}
