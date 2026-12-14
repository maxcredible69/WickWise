"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Numbers that count up once when they scroll into view. Everything here is true of the product today.
 * When there are real usage numbers (traders, analyses), add them here and nowhere else.
 */
const STATS: Array<{ to: number; decimals?: number; prefix?: string; label: string; icon: string }> = [
  { to: 3, label: "Possible answers", icon: "M5 7h14M5 12h14M5 17h9" },
  { to: 4, label: "Levels in every call", icon: "M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5" },
  { to: 1.5, decimals: 1, prefix: "1:", label: "Minimum risk-reward", icon: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8zM12 12h.01" },
  { to: 200, label: "Analyses a month on Ultra", icon: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4" },
];

function useCount(to: number, active: boolean) {
  const [v, setV] = useState(to);
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 1400);
      setV(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    setV(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, active]);
  return v;
}

function Stat({ to, decimals = 0, prefix = "", label, icon, active }: (typeof STATS)[number] & { active: boolean }) {
  const v = useCount(to, active);
  return (
    <div className="wl-stat">
      <span className="wl-stat__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d={icon} />
        </svg>
      </span>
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
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className="wl-sec wl-wrap" aria-label="Wickwise in numbers">
      <div className="wl-stats">
        {STATS.map((s) => (
          <Stat key={s.label} {...s} active={active} />
        ))}
      </div>
    </section>
  );
}
