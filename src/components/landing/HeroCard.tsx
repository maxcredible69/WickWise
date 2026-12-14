import type { CSSProperties } from "react";

// Example data, illustrative only (the footnote under the card says so).
const N = 40;
const SP = 19;
const X0 = 24;
const H = 440;

/** Smooth path through anchor points, with a little deterministic wobble so it reads as price. */
function series(anchors: Array<[number, number]>, wobble = 9): number[] {
  const out: number[] = [];
  for (let i = 0; i < N; i++) {
    let k = 0;
    while (k < anchors.length - 2 && i > anchors[k + 1][0]) k++;
    const [i0, y0] = anchors[k];
    const [i1, y1] = anchors[k + 1];
    const base = y0 + ((y1 - y0) * (i - i0)) / (i1 - i0);
    out.push(i === N - 1 ? y1 : base + Math.sin(i * 2.1) * wobble + Math.cos(i * 0.9 + 1) * wobble * 0.6);
  }
  return out;
}

const CLOSES = series([[0, 95], [12, 175], [28, 335], [N - 1, 270]]);
const CANDLES = CLOSES.map((c, i) => {
  const o = i === 0 ? c + 8 : CLOSES[i - 1];
  const top = Math.min(o, c);
  const bot = Math.max(o, c);
  return { x: X0 + i * SP, o, c, hi: top - (8 + ((i * 7) % 12)), lo: Math.min(bot + (6 + ((i * 5) % 10)), 346), up: c < o };
});

const LEVELS = [
  { id: "tp", label: "Take profit", name: "Take profit", value: "1.0912", y: 70, tone: "buy" },
  { id: "be", label: "Break even", name: "Break even", value: "1.0870", y: 190, tone: "muted" },
  { id: "entry", label: "Entry", name: "Entry", value: "1.0842", y: 270, tone: "entry" },
  { id: "sl", label: "Stop loss", name: "Stop loss", value: "1.0815", y: 350, tone: "sell" },
] as const;
const pct = (y: number) => `${(y / H) * 100}%`;

/**
 * Hero example: one clear result. The chart with its four levels on top, the answer below.
 * Static and complete at first paint: no reveal, no scan, nothing moves.
 */
export function HeroCard() {
  return (
    <div className="wl-hc">
      <div className="wl-hc__glow" aria-hidden="true" />
      <div
        className="wl-hc__card"
        role="img"
        aria-label="Example analysis: Buy EURUSD on the 1 hour chart with 72 percent confidence. Entry 1.0842, stop loss 1.0815, break even 1.0870, take profit 1.0912, risk-reward 1 to 2.59. Invalid if a candle closes below 1.0815."
      >
        <div className="wl-hc__bar" aria-hidden="true">
          <span className="wl-hc__dots">
            <i />
            <i />
            <i />
          </span>
          <span>EURUSD · 1H</span>
        </div>
        <div className="wl-hc__stage" aria-hidden="true">
          <div className="wl-hc__chart">
            <svg viewBox={`0 0 960 ${H}`} preserveAspectRatio="none">
              <rect className="wl-hc__zone wl-hc__zone--buy" x="730" y="70" width="230" height="200" />
              <rect className="wl-hc__zone wl-hc__zone--sell" x="730" y="270" width="230" height="80" />
              {CANDLES.map((c, i) => (
                <g key={i} className={`wl-hc__candle ${c.up ? "is-up" : "is-down"}`}>
                  <line x1={c.x} x2={c.x} y1={c.hi} y2={c.lo} />
                  <rect x={c.x - 5} y={Math.min(c.o, c.c)} width="10" height={Math.max(4, Math.abs(c.c - c.o))} rx="2" />
                </g>
              ))}
              {LEVELS.map((l) => (
                <line key={l.id} className={`wl-hc__line wl-hc__line--${l.tone}`} x1="0" x2="960" y1={l.y} y2={l.y} />
              ))}
            </svg>
          </div>
          {LEVELS.map((l) => (
            <span key={l.id} className={`wl-hc__label wl-hc__label--${l.tone}`} style={{ top: pct(l.y) } as CSSProperties}>
              {l.label}
            </span>
          ))}
        </div>
        <div className="wl-hc__panel" aria-hidden="true">
          <div className="wl-hc__top">
            <span className="wl-hc__pill">
              <svg viewBox="0 0 24 24">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
              BUY
            </span>
            <span className="wl-hc__conf">
              <i>
                <u />
              </i>
              <b>72%</b> confidence
            </span>
            <span className="wl-hc__rr">
              Risk-reward <b>1 : 2.59</b>
            </span>
          </div>
          <dl className="wl-hc__tiles">
            {[LEVELS[2], LEVELS[3], LEVELS[1], LEVELS[0]].map((l) => (
              <div key={l.id} className={`wl-hc__tile wl-hc__tile--${l.tone}`}>
                <dt>{l.name}</dt>
                <dd>{l.value}</dd>
              </div>
            ))}
          </dl>
          <p className="wl-hc__inv">
            <b>Invalid if</b> a candle closes below 1.0815.
          </p>
        </div>
      </div>
    </div>
  );
}
