"use client";

import { useState, type CSSProperties } from "react";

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

function candles(closes: number[], hiMin = 0, loMax = H) {
  return closes.map((c, i) => {
    const o = i === 0 ? c + (closes[1] > c ? -8 : 8) : closes[i - 1];
    const top = Math.min(o, c);
    const bot = Math.max(o, c);
    return {
      x: X0 + i * SP,
      o,
      c,
      hi: Math.max(top - (8 + ((i * 7) % 12)), hiMin),
      lo: Math.min(bot + (6 + ((i * 5) % 10)), loMax),
      up: c < o,
    };
  });
}

type Tone = "entry" | "sell" | "buy" | "muted";
interface Level {
  id: string;
  label: string;
  name: string;
  value: string;
  y: number;
  tone: Tone;
}
type Verdict = "buy" | "sell" | "none";
interface Scenario {
  id: Verdict;
  tab: string;
  pair: string;
  verdict: Verdict;
  conf: number;
  rr?: string;
  candles: ReturnType<typeof candles>;
  levels: Level[];
  zones: Array<{ y: number; h: number; tone: "buy" | "sell" }>;
  inv: [string, string];
  chip: string;
  aria: string;
}

const BUY: Scenario = {
  id: "buy",
  tab: "↑ Buy",
  pair: "EURUSD · 1H",
  verdict: "buy",
  conf: 72,
  rr: "1 : 2.59",
  candles: candles(series([[0, 95], [12, 175], [28, 335], [N - 1, 270]]), 0, 346),
  levels: [
    { id: "entry", label: "Entry", name: "Entry", value: "1.0842", y: 270, tone: "entry" },
    { id: "sl", label: "SL", name: "Stop loss", value: "1.0815", y: 350, tone: "sell" },
    { id: "be", label: "BE", name: "Break even", value: "1.0870", y: 190, tone: "muted" },
    { id: "tp", label: "TP", name: "Take profit", value: "1.0912", y: 70, tone: "buy" },
  ],
  zones: [
    { y: 70, h: 200, tone: "buy" },
    { y: 270, h: 80, tone: "sell" },
  ],
  inv: ["Invalid if", "a candle closes below 1.0815."],
  chip: "Sell-off slowed into a higher low.",
  aria: "Example analysis: Buy EURUSD on the 1 hour chart with 72 percent confidence. Entry 1.0842, stop loss 1.0815, break even 1.0870, take profit 1.0912, risk-reward 1 to 2.59. Invalid if a candle closes below 1.0815.",
};

const SELL: Scenario = {
  id: "sell",
  tab: "↓ Sell",
  pair: "GBPUSD · 4H",
  verdict: "sell",
  conf: 68,
  rr: "1 : 3.00",
  candles: candles(series([[0, 345], [12, 265], [28, 105], [N - 1, 170]]), 94, H),
  levels: [
    { id: "entry", label: "Entry", name: "Entry", value: "1.2745", y: 170, tone: "entry" },
    { id: "sl", label: "SL", name: "Stop loss", value: "1.2790", y: 90, tone: "sell" },
    { id: "be", label: "BE", name: "Break even", value: "1.2700", y: 250, tone: "muted" },
    { id: "tp", label: "TP", name: "Take profit", value: "1.2610", y: 370, tone: "buy" },
  ],
  zones: [
    { y: 170, h: 200, tone: "buy" },
    { y: 90, h: 80, tone: "sell" },
  ],
  inv: ["Invalid if", "a candle closes above 1.2790."],
  chip: "Rally stalled at a lower high.",
  aria: "Example analysis: Sell GBPUSD on the 4 hour chart with 68 percent confidence. Entry 1.2745, stop loss 1.2790, break even 1.2700, take profit 1.2610, risk-reward 1 to 3. Invalid if a candle closes above 1.2790.",
};

const NONE: Scenario = {
  id: "none",
  tab: "No trade",
  pair: "NAS100 · 15M",
  verdict: "none",
  conf: 28,
  candles: candles(series([[0, 235], [N - 1, 225]], 30)),
  levels: [
    { id: "res", label: "Resistance", name: "Resistance", value: "21,480", y: 165, tone: "muted" },
    { id: "sup", label: "Support", name: "Support", value: "21,310", y: 305, tone: "muted" },
  ],
  zones: [],
  inv: ["Revisit if", "price closes outside the range."],
  chip: "Chopping inside a range.",
  aria: "Example analysis: No trade on NAS100, 15 minute chart, 28 percent confidence. Price is chopping between support at 21,310 and resistance at 21,480. Revisit if price closes outside the range.",
};

const SCENARIOS: Record<Verdict, Scenario> = { buy: BUY, sell: SELL, none: NONE };
const ORDER: Verdict[] = ["buy", "sell", "none"];
const WORD = { buy: "BUY", sell: "SELL", none: "NO TRADE" } as const;
const ARROW = { buy: "M12 19V5M5 12l7-7 7 7", sell: "M12 5v14M5 12l7 7 7-7", none: "M5 12h14" } as const;
const pct = (y: number) => `${(y / H) * 100}%`;

/** Hero example: an app window with the chart on top and the result panel below. Pick BUY, SELL or NO TRADE to see each kind of answer. The reveal runs once per pick (CSS only). */
export function HeroCard() {
  const [id, setId] = useState<Verdict>("buy");
  const s = SCENARIOS[id];
  return (
    <div className="wl-hc">
      <div className="wl-hc__glow" aria-hidden="true" />
      <div className="wl-hc__tabs" role="group" aria-label="Example results">
        <span className="wl-hc__try">Try an example</span>
        {ORDER.map((k) => (
          <button key={k} type="button" className="wl-hc__tab" aria-pressed={id === k} onClick={() => setId(k)}>
            {SCENARIOS[k].tab}
          </button>
        ))}
      </div>
      <div className="wl-hc__wrap">
        <div className="wl-hc__card" key={id} role="img" aria-label={s.aria}>
          <div className="wl-hc__bar" aria-hidden="true">
            <span className="wl-hc__dots">
              <i />
              <i />
              <i />
            </span>
            <span>{s.pair}</span>
          </div>
          <div className="wl-hc__stage" aria-hidden="true">
            <div className="wl-hc__chart">
              <svg viewBox={`0 0 960 ${H}`} preserveAspectRatio="none">
                {s.zones.map((z) => (
                  <rect key={z.tone} className={`wl-hc__zone wl-hc__zone--${z.tone}`} style={{ ["--d" as string]: "1.5s" }} x="730" y={z.y} width="230" height={z.h} />
                ))}
                {s.candles.map((c, i) => (
                  <g key={i} className={`wl-hc__candle ${c.up ? "is-up" : "is-down"}`} style={{ ["--i" as string]: i }}>
                    <line x1={c.x} x2={c.x} y1={c.hi} y2={c.lo} />
                    <rect x={c.x - 5} y={Math.min(c.o, c.c)} width="10" height={Math.max(4, Math.abs(c.c - c.o))} rx="2" />
                  </g>
                ))}
                {s.levels.map((l, i) => (
                  <line key={l.id} className={`wl-hc__line wl-hc__line--${l.tone}`} style={{ ["--d" as string]: `${1.5 + i * 0.15}s` }} x1="0" x2="960" y1={l.y} y2={l.y} />
                ))}
              </svg>
            </div>
            <div className="wl-hc__scan" />
            {s.levels.map((l, i) => (
              <span key={l.id} className={`wl-hc__label wl-hc__label--${l.tone}`} style={{ top: pct(l.y), ["--d" as string]: `${1.5 + i * 0.15}s` } as CSSProperties}>
                {l.label}
              </span>
            ))}
          </div>
          <div className="wl-hc__panel" aria-hidden="true">
            <div className="wl-hc__top">
              <span className={`wl-hc__pill wl-hc__pill--${s.verdict}`}>
                <svg viewBox="0 0 24 24">
                  <path d={ARROW[s.verdict]} />
                </svg>
                {WORD[s.verdict]}
              </span>
              <span className="wl-hc__conf">
                <i>
                  <u style={{ width: `${s.conf}%` }} />
                </i>
                <b>{s.conf}%</b> confidence
              </span>
              {s.rr && (
                <span className="wl-hc__rr">
                  Risk-reward <b>{s.rr}</b>
                </span>
              )}
            </div>
            <dl className="wl-hc__tiles" style={{ ["--n" as string]: s.levels.length } as CSSProperties}>
              {s.levels.map((l, i) => (
                <div key={l.id} className={`wl-hc__tile wl-hc__tile--${l.tone}`} style={{ ["--d" as string]: `${2.15 + i * 0.08}s` } as CSSProperties}>
                  <dt>{l.name}</dt>
                  <dd>{l.value}</dd>
                </div>
              ))}
            </dl>
            <p className="wl-hc__inv">
              <b>{s.inv[0]}</b> {s.inv[1]}
            </p>
          </div>
        </div>
        <span className="wl-hc__chip" key={`chip-${id}`} aria-hidden="true">
          {s.chip}
        </span>
      </div>
    </div>
  );
}
