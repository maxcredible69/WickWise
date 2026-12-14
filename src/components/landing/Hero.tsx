import Link from "next/link";
import { ChartMockup } from "./ChartMockup";

/** Server-rendered, visible at once: the copy and the mockup fade in with CSS only. */
export function Hero() {
  return (
    <section className="wl-hero" aria-labelledby="hero-h">
      <div className="wl-wrap wl-hero__copy">
        <h1 id="hero-h">
          Read the chart.
          <span>Skip the doubt.</span>
        </h1>
        <p className="wl-lead">Drop in a screenshot. Get BUY, SELL or NO TRADE with the levels and the why, in seconds.</p>
        <div className="wl-cta">
          <Link href="/signup" className="wl-pill wl-pill--lg">
            Get started
          </Link>
          <a href="#pricing" className="wl-textlink">
            See pricing <span aria-hidden="true">›</span>
          </a>
        </div>
        <p className="wl-fine">Not financial advice. Trading involves risk of loss.</p>
      </div>
      <div className="wl-wrap wl-hero__stage">
        <div className="wl-hero__mock">
          <ChartMockup />
        </div>
        <p className="wl-foot">Example data, for illustration only.</p>
      </div>
      <p className="wl-works">Works with screenshots from TradingView, MetaTrader, cTrader and more.</p>
    </section>
  );
}
