"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HeroCard } from "@/components/landing/HeroCard";
import { PricingTiers } from "@/components/PricingTiers";
import { SiteFooter } from "@/components/PublicShell";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Wordmark } from "@/components/labels";
import "../styles/landing.css";

const NAV: Array<[string, string]> = [
  ["how", "How it works"],
  ["features", "What you get"],
  ["pricing", "Pricing"],
  ["faq", "FAQ"],
];

const STEPS: Array<[string, string, string]> = [
  ["01", "Drop a screenshot", "Any timeframe, any platform."],
  ["02", "Get the call", "BUY, SELL or NO TRADE, with levels and reasons."],
  ["03", "Log the trade", "Track results and see your own numbers."],
];

const FAQ: Array<[string, string]> = [
  ["Is this financial advice?", "No. Wickwise reads a chart and shows a structured view with levels and reasons. It does not know your account, your risk or the next candle. Every decision and every loss is yours."],
  ["How accurate is it?", "It can be wrong. A chart is a picture of the past and no tool knows the next candle. That is why every result comes with an Invalid if condition, and why NO TRADE is a real answer. Wickwise makes no performance promises."],
  ["Which charts and brokers does it work with?", "Any. You upload a screenshot, so it does not matter which platform or broker you use. Wickwise reads the pair and the timeframe from the image."],
  ["Which markets does the position sizing cover?", "Forex (pip value, lots) and futures (tick value, contracts) at launch. The analysis itself reads any chart you upload."],
  ["Is there a limit on analyses?", "Yes. Each plan has a monthly limit, and a fair-use cap of about 15 analyses per day keeps the whole month from being used up at once."],
  ["What happens to my charts?", "Your charts and analyses are saved in your account so you can reopen them in your history. They belong to you. Deleting your account in Profile removes them with all your other data, and your charts are not used to train models."],
  ["What happens when there is no clean setup?", "You get NO TRADE. Wickwise is not forced into a direction, and an unclear chart is an answer too."],
  ["Can I cancel?", "Yes, any time in the billing portal. Plans are billed monthly."],
];

export default function LandingPage() {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("");

  // Current section in the nav: only while at least 40% of it (or of the viewport, for tall sections) is visible, so nothing is active in the hero.
  useEffect(() => {
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const room = Math.min(e.boundingClientRect.height, e.rootBounds?.height ?? window.innerHeight);
          visible.set(e.target.id, room > 0 ? e.intersectionRect.height / room : 0);
        });
        const hit = NAV.map(([id]) => id).filter((id) => (visible.get(id) ?? 0) >= 0.4);
        setActive(hit.length ? hit.reduce((best, id) => ((visible.get(id) ?? 0) > (visible.get(best) ?? 0) ? id : best)) : "");
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    NAV.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!menu) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [menu]);

  return (
    <div className="wl">
      <a href="#main" className="ww-skip ww-button ww-button--primary label">
        Skip to content
      </a>
      <header className="wl-header">
        <div className="ww-container wl-header__in">
          <Link href="/" aria-label="Wickwise home" className="ww-wordmark-link wl-logo">
            <Wordmark height={32} />
          </Link>
          <nav className="wl-nav" aria-label="Sections">
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="label" aria-current={active === id ? "true" : undefined}>
                {label}
              </a>
            ))}
          </nav>
          <div className="wl-header__cta">
            <ThemeToggle />
            <Link href="/login" className="ww-button ww-button--ghost ww-button--sm label wl-login">
              Log in
            </Link>
            <Link href="/signup" className="ww-button ww-button--primary ww-button--sm label">
              Get started
            </Link>
            <button type="button" className="ww-button ww-button--secondary ww-button--sm label wl-burger" aria-expanded={menu} aria-controls="wl-mobile" onClick={() => setMenu((m) => !m)}>
              {menu ? "Close" : "Menu"}
            </button>
          </div>
        </div>
        {menu && (
          <nav id="wl-mobile" className="wl-mobile" aria-label="Sections">
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="body" onClick={() => setMenu(false)}>
                {label}
              </a>
            ))}
            <Link href="/login" className="body" onClick={() => setMenu(false)}>
              Log in
            </Link>
            <Link href="/signup" className="body wl-mobile__cta" onClick={() => setMenu(false)}>
              Get started
            </Link>
          </nav>
        )}
      </header>

      <main id="main">
        <section className="wl-hero">
          <div className="ww-container wl-hero__in">
            <div className="wl-hero__copy">
              <h1 className="wl-display">
                Read the chart.
                <span>Know when you&apos;re wrong.</span>
              </h1>
              <p className="subtitle ww-muted">Drop in a screenshot. Get BUY, SELL or NO TRADE with the levels and the why, in seconds.</p>
              <div className="wl-cta">
                <Link href="/signup" className="ww-button ww-button--primary ww-button--lg label">
                  Get started
                </Link>
                <a href="#pricing" className="ww-button ww-button--secondary ww-button--lg label">
                  See pricing
                </a>
              </div>
              <p className="body-sm ww-muted">Works with screenshots from TradingView, MetaTrader, cTrader and more.</p>
              <p className="caption ww-muted">Not financial advice. Trading involves risk of loss.</p>
            </div>
            <div className="wl-hero__example">
              <HeroCard />
              <p className="caption ww-muted wl-note">Example data, for illustration only.</p>
            </div>
          </div>
        </section>

        <section id="how" className="wl-sec" aria-labelledby="how-h">
          <div className="ww-container wl-split">
            <div className="wl-split__title">
              <h2 id="how-h" className="headline">
                Screenshot in. Decision out.
              </h2>
              <p className="subtitle ww-muted">Stop staring at the chart for an hour. Wickwise reads it in seconds and tells you when it would be wrong.</p>
            </div>
            <ol className="wl-steps">
              {STEPS.map(([n, t, d]) => (
                <li key={n}>
                  <span className="figure ww-num wl-step__n" aria-hidden="true">
                    {n}
                  </span>
                  <div>
                    <h3 className="title">
                      <span className="wl-sr">Step {n.replace("0", "")}: </span>
                      {t}
                    </h3>
                    <p className="body ww-muted">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="features" className="wl-sec" aria-labelledby="feat-h">
          <div className="ww-container">
            <div className="wl-center">
              <h2 id="feat-h" className="headline">
                Everything around the trade.
              </h2>
              <p className="subtitle ww-muted">The verdict is the start. Wickwise also sizes the position and keeps your results.</p>
            </div>
            <div className="wl-cols">
              <article>
                <h3 className="title">Every call says when it&apos;s wrong.</h3>
                <p className="body ww-muted">Each result ends with the condition that makes the setup invalid, so you know when to step aside.</p>
              </article>
              <article>
                <h3 className="title">Size before you click.</h3>
                <p className="figure ww-num">0.92 lots</p>
                <p className="body ww-muted">Risk 1% of $25,000 with a 27 pip stop. Forex and futures, prefilled from your analysis.</p>
              </article>
              <article>
                <h3 className="title">Your own numbers.</h3>
                <p className="figure ww-num">62% win rate</p>
                <p className="body ww-muted">Average risk-reward 1 : 2.22 and PnL +$2,131, counted only from the trades you log.</p>
              </article>
            </div>
            <p className="caption ww-muted wl-note wl-note--center">Example data, for illustration only.</p>
          </div>
        </section>

        <section id="pricing" className="wl-sec" aria-labelledby="pricing-h">
          <div className="ww-container">
            <div className="wl-center">
              <h2 id="pricing-h" className="headline">
                Pick your pace.
              </h2>
              <p className="subtitle ww-muted">Two plans, billed monthly. Cancel any time in the billing portal.</p>
            </div>
            <div className="wl-tiers">
              <PricingTiers onChoose={(plan) => router.push(`/signup?plan=${plan}`)} />
            </div>
          </div>
        </section>

        <section id="faq" className="wl-sec" aria-labelledby="faq-h">
          <div className="ww-container wl-split">
            <div className="wl-split__title">
              <h2 id="faq-h" className="headline">
                Fair questions.
              </h2>
            </div>
            <div className="wl-faq">
              {FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary className="body">
                    {q}
                    <svg className="ww-icon" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </summary>
                  <p className="body ww-muted">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="wl-sec wl-final" aria-label="Get started">
          <div className="ww-container wl-center">
            <h2 className="headline">Your next trade deserves a second look.</h2>
            <Link href="/signup" className="ww-button ww-button--primary ww-button--lg label">
              Get started
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
