"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Numbers that count up once when they scroll into view. Everything here is true of the product today.
 * When there are real usage numbers (traders, analyses), add them here and nowhere else.
 */
const STATS: Array<{ to: number; decimals?: number; prefix?: string; label: string }> = [
  { to: 3, label: "Possible answers" },
  { to: 4, label: "Levels in every call" },
  { to: 1.5, decimals: 1, prefix: "1:", label: "Minimum risk-reward" },
  { to: 200, label: "Analyses a month on Ultra" },
];

function useCount(to: number, active: boolean, delay: number) {
  const [v, setV] = useState(to);
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / 2000));
      setV(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    setV(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, active, delay]);
  return v;
}

function Stat({ to, decimals = 0, prefix = "", label, active, i }: (typeof STATS)[number] & { active: boolean; i: number }) {
  const v = useCount(to, active, i * 140);
  return (
    <div className="wl-stat" style={{ "--i": i } as CSSProperties}>
      <b className="wl-num">
        {prefix}
        {v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
      </b>
      <span className="wl-stat__label">{label}</span>
    </div>
  );
}

export function Stats() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setActive(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className="wl-sec wl-wrap" aria-label="Wickwise in numbers">
      <div className={`wl-stats ${ready ? "is-ready" : ""} ${active ? "is-on" : ""}`}>
        {STATS.map((s, i) => (
          <Stat key={s.label} {...s} active={active} i={i} />
        ))}
      </div>
    </section>
  );
}
