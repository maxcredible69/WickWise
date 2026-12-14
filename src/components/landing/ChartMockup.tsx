import type { CSSProperties } from "react";

// Example data, illustrative only (a footnote next to every use says so).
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

export const LEVELS = [
  { id: "tp", short: "TP", name: "Take profit", value: "1.0912", y: 70, tone: "buy" },
  { id: "be", short: "BE", name: "Break even", value: "1.0870", y: 190, tone: "muted" },
  { id: "entry", short: "Entry", name: "Entry", value: "1.0842", y: 270, tone: "entry" },
  { id: "sl", short: "SL", name: "Stop loss", value: "1.0815", y: 350, tone: "sell" },
] as const;

export const ARIA =
  "Example analysis: Buy EURUSD on the 1 hour chart with 72 percent confidence. Entry 1.0842, stop loss 1.0815, break even 1.0870, take profit 1.0912, risk-reward 1 to 2.59. Invalid if a candle closes below 1.0815.";

/** Window title bar. */
export function Chrome({ title = "EURUSD · 1H" }: { title?: string }) {
  return (
    <div className="wl-cm__bar" aria-hidden="true">
      <span className="wl-cm__dots">
        <i />
        <i />
        <i />
      </span>
      <span>{title}</span>
    </div>
  );
}

/** The candlestick chart. With `levels` the zones and the four level lines are drawn on top (they animate in). */
export function ChartSvg({ levels = true }: { levels?: boolean }) {
  return (
    <svg className="wl-cm__svg" viewBox={`0 0 960 ${H}`} aria-hidden="true" focusable="false">
      {[60, 150, 240, 330, 410].map((y) => (
        <line key={y} className="wl-cm__grid" x1="0" x2="960" y1={y} y2={y} />
      ))}
      {levels && (
        <g className="wl-cm__levels">
          <rect className="wl-cm__zone wl-cm__zone--buy" x="736" y="70" width="224" height="200" />
          <rect className="wl-cm__zone wl-cm__zone--sell" x="736" y="270" width="224" height="80" />
        </g>
      )}
      {CANDLES.map((c, i) => (
        <g key={i} className={`wl-cm__candle ${c.up ? "is-up" : "is-down"}`} style={{ "--i": i } as CSSProperties}>
          <line x1={c.x} x2={c.x} y1={c.hi} y2={c.lo} />
          <rect x={c.x - 5} y={Math.min(c.o, c.c)} width="10" height={Math.max(4, Math.abs(c.c - c.o))} rx="2" />
        </g>
      ))}
      {levels && (
        <g className="wl-cm__levels">
          {LEVELS.map((l, i) => (
            <g key={l.id} className={`wl-cm__lv wl-cm__lv--${l.tone}`} style={{ "--k": i } as CSSProperties}>
              <path className="wl-cm__line" pathLength={1} d={`M0 ${l.y}H820`} />
              <rect className="wl-cm__pill" x={l.short.length > 3 ? 826 : 840} y={l.y - 20} width={l.short.length > 3 ? 120 : 92} height="40" rx="20" />
              <text className="wl-cm__txt" x={l.short.length > 3 ? 886 : 886} y={l.y + 10} textAnchor="middle">
                {l.short}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

/** Verdict, confidence and the four levels as a tile row. */
export function ResultPanel() {
  return (
    <div className="wl-cm__res">
      <div className="wl-cm__verdict">
        <p className="wl-cm__call">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
          BUY
          <span className="wl-num">72%</span>
        </p>
        <p className="wl-cm__invalid">Invalid if a candle closes below 1.0815.</p>
      </div>
      <dl className="wl-cm__tiles">
        {[LEVELS[2], LEVELS[3], LEVELS[1], LEVELS[0]].map((l) => (
          <div key={l.id} className={`wl-cm__tile wl-cm__tile--${l.tone}`}>
            <dt>{l.name}</dt>
            <dd className="wl-num">{l.value}</dd>
          </div>
        ))}
      </dl>
      <p className="wl-cm__rr">
        Risk-reward <b className="wl-num">1 : 2.59</b>
      </p>
    </div>
  );
}

/** The full product mockup used in the hero. */
export function ChartMockup() {
  return (
    <div className="wl-cm" role="img" aria-label={ARIA}>
      <Chrome />
      <ChartSvg />
      <ResultPanel />
    </div>
  );
}
