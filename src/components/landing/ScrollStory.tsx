"use client";

import { useEffect, useRef, useState } from "react";
import { ChartSvg, Chrome, ResultPanel } from "./ChartMockup";

const STEPS: Array<[string, string]> = [
  ["Drop a screenshot.", "Any timeframe, any platform. Wickwise reads the pair and the timeframe from the image."],
  ["Get the call.", "BUY, SELL or NO TRADE, with entry, stop loss, break even, take profit and the condition that would make it wrong."],
  ["Log the trade.", "One tap adds it to your journal. Track results and see your own numbers."],
];

/** Sticky, scroll-driven story: the section is tall, the stage stays in view and the step follows the scroll position. */
export function ScrollStory() {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      setStep(p < 0.3 ? 0 : p < 0.66 ? 1 : 2);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="how" ref={ref} className="wl-story" data-step={step} aria-labelledby="how-h">
      <div className="wl-story__sticky">
        <div className="wl-wrap wl-story__in">
          <h2 id="how-h" className="wl-story__title">
            Screenshot in. Decision out.
          </h2>
          <div className="wl-story__caps" aria-live="polite">
            {STEPS.map(([t, d], i) => (
              <div key={t} className={`wl-story__cap ${i === step ? "is-on" : ""}`} aria-hidden={i !== step}>
                <p className="wl-story__n">
                  <span className="wl-sr">Step </span>
                  {i + 1} of 3
                </p>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>

          <div className="wl-story__stage" aria-hidden="true">
            <div className="wl-story__drop">
              <span>Drop a chart screenshot</span>
            </div>
            <div className="wl-story__card">
              <div className="wl-cm wl-cm--story">
                <Chrome title={step === 0 ? "EURUSD-1H.png" : "EURUSD · 1H"} />
                <ChartSvg />
                <div className="wl-story__res">
                  <div>
                    <ResultPanel />
                  </div>
                </div>
              </div>
            </div>
            <div className="wl-story__journal">
              <p className="wl-story__jh">Journal</p>
              <ul>
                <li className="is-new">
                  <span>Today</span>
                  <b>EURUSD</b>
                  <span className="wl-dir wl-dir--buy">↑ BUY</span>
                  <span className="wl-num">1.0842</span>
                  <span className="wl-muted">Open</span>
                </li>
                <li>
                  <span>Dec 11</span>
                  <b>GBPUSD</b>
                  <span className="wl-dir wl-dir--sell">↓ SELL</span>
                  <span className="wl-num">1.2630</span>
                  <span className="wl-num wl-win">+1.8R</span>
                </li>
                <li>
                  <span>Dec 10</span>
                  <b>NAS100</b>
                  <span className="wl-dir wl-dir--buy">↑ BUY</span>
                  <span className="wl-num">21,480</span>
                  <span className="wl-num wl-loss">−1.0R</span>
                </li>
              </ul>
            </div>
          </div>
          <p className="wl-foot">Example data, for illustration only.</p>
        </div>
      </div>
    </section>
  );
}
