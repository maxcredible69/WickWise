"use client";

import { useEffect, useRef, useState } from "react";

/** Counts from 0 to `to` once when it enters the viewport. Shows the final value without JS and with reduced motion. */
function CountUp({ to, decimals = 0, prefix = "", suffix = "" }: { to: number; decimals?: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(to);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !ref.current) return;
    setV(0);
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (now: number) => {
          const k = Math.min(1, (now - t0) / 1100);
          setV(to * (1 - Math.pow(1 - k, 3)));
          if (k < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(ref.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to]);

  return (
    <span ref={ref} className="wl-num">
      {prefix}
      {v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      {suffix}
    </span>
  );
}

export function Bento() {
  return (
    <section id="features" className="wl-sec wl-wrap" aria-labelledby="feat-h">
      <div className="wl-head" data-rv>
        <h2 id="feat-h">Everything around the trade.</h2>
        <p>The verdict is the start. Wickwise also sizes the position and keeps your results.</p>
      </div>
      <div className="wl-bento">
        <article className="wl-glass wl-bcard" data-rv style={{ "--d": "0ms" } as React.CSSProperties}>
          <h3>Verdict</h3>
          <p className="wl-bcard__big">Knows when it&apos;s wrong.</p>
          <p className="wl-bchip">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
            BUY <CountUp to={72} suffix="%" />
          </p>
          <p className="wl-bcard__line">Invalid if a candle closes below 1.0815.</p>
          <ul className="wl-bcard__list">
            <li>Sell-off slowed into a higher low.</li>
            <li>Stop sits under the swing low.</li>
          </ul>
        </article>

        <article className="wl-glass wl-bcard" data-rv style={{ "--d": "90ms" } as React.CSSProperties}>
          <h3>Risk calculator</h3>
          <p className="wl-bcard__big wl-bcard__num">
            <CountUp to={0.92} decimals={2} /> lots
          </p>
          <p className="wl-bcard__line">1% of $25,000 · 27 pip stop</p>
          <p className="wl-bcard__sub">Forex with pip value and lots, futures with tick value and contracts.</p>
        </article>

        <article className="wl-glass wl-bcard" data-rv style={{ "--d": "180ms" } as React.CSSProperties}>
          <h3>Journal</h3>
          <div className="wl-eq" aria-hidden="true">
            <svg viewBox="0 0 300 110" preserveAspectRatio="none">
              <path className="wl-eq__fill" d="M0 96 L25 90 L50 93 L75 70 L100 76 L125 50 L150 56 L175 34 L200 42 L225 20 L250 26 L275 10 L300 6 L300 110 L0 110Z" />
              <path className="wl-eq__line" pathLength={1} d="M0 96 L25 90 L50 93 L75 70 L100 76 L125 50 L150 56 L175 34 L200 42 L225 20 L250 26 L275 10 L300 6" />
            </svg>
          </div>
          <dl className="wl-stats">
            <div>
              <dt>Win rate</dt>
              <dd>
                <CountUp to={62} suffix="%" />
              </dd>
            </div>
            <div>
              <dt>Avg. risk-reward</dt>
              <dd>
                1 : <CountUp to={2.22} decimals={2} />
              </dd>
            </div>
            <div>
              <dt>Result</dt>
              <dd>
                <CountUp to={2131} prefix="+$" />
              </dd>
            </div>
          </dl>
        </article>
      </div>
      <p className="wl-foot">Example data, for illustration only.</p>
    </section>
  );
}
