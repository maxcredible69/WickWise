"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HeroCard } from "@/components/landing/HeroCard";
import { Stats } from "@/components/landing/Stats";
import { CalcWindow, CallWindow, HistoryWindow, JournalWindow, NoTradeWindow, StatsWindow, UploadWindow } from "@/components/landing/Windows";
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

        {/* How it works: three screens side by side */}
        <section id="how" className="wl-sec wl-wrap" aria-labelledby="how-h">
          <div className="wl-head">
            <h2 id="how-h">Screenshot in. Decision out.</h2>
          </div>
          <ol className="wl-tri">
            <li>
              <UploadWindow />
              <h3>1. Drop in a screenshot.</h3>
              <p>Any chart, any platform.</p>
            </li>
            <li>
              <CallWindow />
              <h3>2. Get the call.</h3>
              <p>BUY, SELL or NO TRADE, with the levels and the reasons.</p>
            </li>
            <li>
              <JournalWindow />
              <h3>3. Log the trade.</h3>
              <p>One tap adds it to your journal.</p>
            </li>
          </ol>
        </section>

        <Stats />

        {/* Calculator: copy left, window right */}
        <section id="features" className="wl-sec wl-wrap wl-row" aria-labelledby="f1-h">
          <div className="wl-row__copy">
            <h2 id="f1-h">Size every trade.</h2>
            <p>Position size for your account in one step. Forex with pip value, futures with tick value.</p>
          </div>
          <CalcWindow />
        </section>

        {/* History and numbers: two screens side by side */}
        <section className="wl-sec wl-wrap" aria-label="History and statistics">
          <div className="wl-pair">
            <div>
              <HistoryWindow />
              <h3>Every chart, saved.</h3>
              <p>Reopen any past analysis with its chart and levels.</p>
            </div>
            <div>
              <StatsWindow />
              <h3>Know your numbers.</h3>
              <p>Win rate and risk-reward, from your own trades.</p>
            </div>
          </div>
        </section>

        {/* The honest answer: centered */}
        <section className="wl-sec wl-wrap wl-center" aria-labelledby="f4-h">
          <h2 id="f4-h">Sometimes the answer is no.</h2>
          <p>When there is no clean setup, Wickwise says NO TRADE. It never forces a direction.</p>
          <div className="wl-center__win">
            <NoTradeWindow />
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
                <p className="wl-tier__lead">{t.lead}</p>
                <div className="wl-tier__list">
                  {t.head && <p className="wl-tier__what">{t.head}</p>}
                  <ul>
                    {t.features.map((f) => (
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
            <p className="wl-final__sub">From ${PLAN_CONFIG[0].price} a month. Cancel any time.</p>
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
