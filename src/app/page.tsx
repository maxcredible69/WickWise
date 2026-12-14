"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HeroCard } from "@/components/landing/HeroCard";
import { Testimonials } from "@/components/landing/Testimonials";
import { Wordmark } from "@/components/labels";
import { PLAN_CONFIG, perAnalysis } from "@/lib/plans";
import "../styles/shell.css";
import "../styles/landing.css";

const NAV: Array<[string, string]> = [
  ["how", "How it works"],
  ["features", "What you get"],
  ["pricing", "Pricing"],
  ["faq", "FAQ"],
];

const FAQ: Array<[string, string]> = [
  ["Is this financial advice?", "No. Wickwise reads a chart and shows a structured view with levels and reasons. It does not know your account, your risk or the next candle. Every decision and every loss is yours."],
  ["How accurate is it?", "It can be wrong. A chart is a picture of the past and no tool knows the next candle. That is why every result comes with an Invalid if condition, and why NO TRADE is a real answer. Wickwise makes no performance promises."],
  ["Which charts and brokers does it work with?", "Any. You upload a screenshot, so it does not matter which platform or broker you use. Wickwise reads the pair and the timeframe from the image."],
  ["What happens to my charts?", "Your charts and analyses are saved in your account so you can reopen them in your history. They belong to you. Deleting your account in Profile removes them with all your other data, and your charts are not used to train models."],
  ["Can I cancel?", "Yes, any time in the billing portal. Plans are billed monthly."],
];

const Check = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

export default function LandingPage() {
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
    <div className="ui wd wl">
      <a href="#main" className="wl-skip">
        Skip to content
      </a>
      <header className="wl-header">
        <div className="wl-wrap wl-header__in">
          <Link href="/" aria-label="Wickwise home" className="wl-logo">
            <Wordmark height={32} />
          </Link>
          <nav className="wl-nav" aria-label="Sections">
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`} aria-current={active === id ? "true" : undefined}>
                {label}
              </a>
            ))}
          </nav>
          <div className="wl-header__cta">
            <Link href="/login" className="wl-btn wl-btn--ghost wl-btn--sm">
              Log in
            </Link>
            <Link href="/signup" className="wl-btn wl-btn--primary wl-btn--sm">
              Get started
            </Link>
            <button type="button" className="wl-burger" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="wl-mobile" onClick={() => setMenu((m) => !m)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={menu ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
              </svg>
            </button>
          </div>
        </div>
        {menu && (
          <nav id="wl-mobile" className="wl-mobile" aria-label="Sections">
            {NAV.map(([id, label]) => (
              <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>
                {label}
              </a>
            ))}
            <Link href="/login" onClick={() => setMenu(false)}>
              Log in
            </Link>
          </nav>
        )}
      </header>

      <main id="main">
        {/* Hero: one short promise, one clear example */}
        <section className="wl-hero">
          <div className="wl-wrap wl-hero__in">
            <div className="wl-hero__copy">
              <h1>
                Read the chart.
                <span>Skip the doubt.</span>
              </h1>
              <p className="wl-lead">Drop in a screenshot. Get a clear call in seconds.</p>
              <div className="wl-cta">
                <Link href="/signup" className="wl-btn wl-btn--primary wl-btn--lg">
                  Get started
                </Link>
                <a href="#pricing" className="wl-btn wl-btn--secondary wl-btn--lg">
                  See pricing
                </a>
              </div>
              <p className="wl-fine">Not financial advice.</p>
            </div>
            <div className="wl-hero__side">
              <HeroCard />
              <p className="wl-foot">Example data, for illustration only.</p>
            </div>
          </div>
        </section>

        {/* Facts: only things that are true of the product */}
        <section className="wl-sec wl-wrap" aria-labelledby="facts-h">
          <div className="wl-head">
            <h2 id="facts-h">Wickwise in numbers.</h2>
          </div>
          <dl className="wl-facts">
            {[
              ["3", "possible answers"],
              ["4", "levels in every call"],
              ["1 : 1.5", "minimum risk-reward"],
              ["15 to 200", "analyses a month"],
            ].map(([n, l]) => (
              <div key={n}>
                <dt>{l}</dt>
                <dd className="wl-num">{n}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* The problem, in the trader's own words */}
        <section className="wl-sec wl-wrap wl-pain" aria-labelledby="pain-h">
          <div className="wl-pain__lead">
            <h2 id="pain-h">Sound familiar?</h2>
          </div>
          <div className="wl-pain__qs">
            <p>Is this a real breakout, or a trap?</p>
            <p>Where should my stop actually go?</p>
            <p>Should I even take this trade?</p>
          </div>
          <p className="wl-pain__a">
            <b>Wickwise answers all three.</b>
          </p>
        </section>

        {/* How it works */}
        <section id="how" className="wl-sec wl-wrap" aria-labelledby="how-h">
          <div className="wl-head">
            <h2 id="how-h">Screenshot in. Decision out.</h2>
          </div>
          <ol className="wl-steps">
            {[
              ["Drop a screenshot", "Any chart, any platform.", "drop"],
              ["Get the call", "BUY, SELL or NO TRADE, with the levels.", "call"],
              ["Log the trade", "See your own results over time.", "log"],
            ].map(([t, d, v], i) => (
              <li key={t}>
                <div className="wl-sv" aria-hidden="true">
                  {v === "drop" && (
                    <span className="wl-sv__drop">
                      <svg viewBox="0 0 24 24">
                        <path d="M12 16V4m0 0L7 9m5-5l5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
                      </svg>
                      EURUSD-1H.png
                    </span>
                  )}
                  {v === "call" && (
                    <span className="wl-sv__call">
                      <b>
                        <svg viewBox="0 0 24 24">
                          <path d="M12 19V5M5 12l7-7 7 7" />
                        </svg>
                        BUY <i>72%</i>
                      </b>
                    </span>
                  )}
                  {v === "log" && (
                    <span className="wl-sv__log">
                      <span>EURUSD</span>
                      <b>↑ BUY</b>
                      <em>+1.8R</em>
                    </span>
                  )}
                </div>
                <h3>
                  <span className="wl-step__n" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="wl-sr">Step {i + 1}: </span>
                  {t}
                </h3>
                <p>{d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* What you get: one idea per section, copy on one side, one simple picture on the other */}
        <section id="features" className="wl-sec wl-wrap wl-row" aria-labelledby="f1-h">
          <div className="wl-row__copy">
            <h2 id="f1-h">It tells you when it&apos;s wrong.</h2>
            <p>Every call comes with the one thing that would prove it wrong.</p>
          </div>
          <div className="wl-card wl-row__vis">
            <span className="wl-chip">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
              BUY <b>72%</b>
            </span>
            <p className="wl-invalid">
              <b>Invalid if</b> a candle closes below 1.0815.
            </p>
          </div>
        </section>

        <section className="wl-sec wl-wrap wl-row wl-row--flip" aria-labelledby="f2-h">
          <div className="wl-row__copy">
            <h2 id="f2-h">Size every trade.</h2>
            <p>Position size for your account, in one step.</p>
          </div>
          <div className="wl-card wl-row__vis">
            <p className="wl-big">0.92 lots</p>
            <p className="wl-line">1% of $25,000 · 27 pip stop</p>
          </div>
        </section>

        <section className="wl-sec wl-wrap wl-row" aria-labelledby="f3-h">
          <div className="wl-row__copy">
            <h2 id="f3-h">Know your numbers.</h2>
            <p>Your win rate and risk-reward, from your own trades.</p>
          </div>
          <div className="wl-card wl-row__vis">
            <div className="wl-equity" aria-hidden="true">
              <svg viewBox="0 0 600 120" preserveAspectRatio="none">
                <path className="wl-equity__fill" d="M0 104 L50 96 L100 100 L150 74 L200 82 L250 52 L300 60 L350 34 L400 44 L450 20 L500 28 L550 10 L600 6 L600 120 L0 120Z" />
                <path pathLength="1" className="wl-equity__line" d="M0 104 L50 96 L100 100 L150 74 L200 82 L250 52 L300 60 L350 34 L400 44 L450 20 L500 28 L550 10 L600 6" />
              </svg>
            </div>
            <p className="wl-line">62% win rate</p>
          </div>
        </section>
        <p className="wl-foot wl-wrap">Example data, for illustration only.</p>

        <Testimonials />

        {/* Pricing */}
        <section id="pricing" className="wl-sec wl-wrap" aria-labelledby="pricing-h">
          <div className="wl-head">
            <h2 id="pricing-h">Pick your pace.</h2>
            <p>Billed monthly. Cancel any time.</p>
          </div>
          <div className="wl-tiers">
            {PLAN_CONFIG.map((t) => (
              <div key={t.plan} className={`wl-card wl-tier ${t.recommended ? "is-featured" : ""}`}>
                <div className="wl-tier__head">
                  <h3>{t.name}</h3>
                  {t.recommended && <span className="wl-tag">Recommended</span>}
                </div>
                <p className="wl-tier__price">
                  <b>${t.price}</b> per month
                </p>
                <p className="wl-tier__per">${perAnalysis(t.plan)} per analysis</p>
                <div className="wl-tier__list">
                  <ul>
                    {[t.features[0], ...(t.plan === "ultra" ? [t.features[1]] : [])].map((f) => (
                      <li key={f}>
                        <Check />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link href={`/signup?plan=${t.plan}`} className={`wl-btn wl-btn--lg wl-btn--block ${t.recommended ? "wl-btn--primary" : "wl-btn--secondary"}`}>
                  Choose {t.name}
                </Link>
              </div>
            ))}
          </div>
          <p className="wl-common">Every plan includes the verdict, the journal and the risk calculator.</p>
        </section>

        {/* FAQ */}
        <section id="faq" className="wl-sec wl-wrap wl-faqsec" aria-labelledby="faq-h">
          <div className="wl-faqsec__title">
            <h2 id="faq-h">Fair questions.</h2>
          </div>
          <div className="wl-faq">
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing */}
        <section className="wl-sec wl-wrap">
          <div className="wl-final">
            <h2>Your next trade deserves a second look.</h2>
            <Link href="/signup" className="wl-btn wl-btn--white wl-btn--lg">
              Get started
            </Link>
          </div>
        </section>
      </main>

      <footer className="wl-footer">
        <div className="wl-wrap wl-footer__in">
          <p>© {new Date().getFullYear()} Wickwise. Not financial advice.</p>
          <nav aria-label="Legal">
            <Link href="/legal/terms">Terms</Link>
            <Link href="/legal/privacy">Privacy</Link>
            <Link href="/legal/risk">Risk disclosure</Link>
            <Link href="/legal/imprint">Imprint</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
