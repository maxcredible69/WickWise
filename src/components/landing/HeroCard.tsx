import { Icon } from "@/components/Icon";

// Example data, illustrative only (a caption under the example says so). Static: no motion.
const N = 36;
const SP = 15;
const X0 = 14;
const H = 300;

function series(anchors: Array<[number, number]>, wobble = 8): number[] {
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

const CLOSES = series([[0, 60], [10, 120], [24, 232], [N - 1, 190]]);
const CANDLES = CLOSES.map((c, i) => {
  const o = i === 0 ? c + 6 : CLOSES[i - 1];
  const top = Math.min(o, c);
  const bot = Math.max(o, c);
  return { x: X0 + i * SP, o, c, hi: top - (5 + ((i * 7) % 9)), lo: Math.min(bot + (4 + ((i * 5) % 8)), 242), up: c < o };
});

// y positions follow the prices (higher price, higher up)
const LINES = [
  { id: "tp2", name: "Take profit 2", y: 40, kind: "tp" },
  { id: "tp1", name: "Take profit 1", y: 92, kind: "tp" },
  { id: "entry", name: "Entry", y: 190, kind: "entry" },
  { id: "sl", name: "Stop loss", y: 248, kind: "sl" },
] as const;

const ROW = [
  { name: "Entry", value: "1.0842", kind: "entry" },
  { name: "Stop loss", value: "1.0815", kind: "sl" },
  { name: "Take profit 1", value: "1.0887", kind: "tp" },
  { name: "Take profit 2", value: "1.0912", kind: "tp" },
] as const;

/** Hero example: chart, verdict and levels on the canvas, separated by hairlines. No card, no motion. */
export function HeroCard() {
  return (
    <figure className="wl-ex" aria-label="Example analysis: Buy EURUSD on the 1 hour chart with 72 percent confidence. Entry 1.0842, stop loss 1.0815, take profit 1 1.0887, take profit 2 1.0912. Invalid if a candle closes below 1.0815.">
      <p className="wl-ex__meta caption ww-muted">EURUSD · 1H</p>
      <svg className="wl-ex__chart" viewBox={`0 0 600 ${H}`} role="presentation" aria-hidden="true">
        {LINES.map((l) => (
          <g key={l.id} className={`wl-ex__line wl-ex__line--${l.kind}`}>
            <line x1="0" x2="600" y1={l.y} y2={l.y} />
            <text x="590" y={l.y - 6} textAnchor="end">
              {l.name}
            </text>
          </g>
        ))}
        {CANDLES.map((c, i) => (
          <g key={i} className={`wl-ex__candle ${c.up ? "is-up" : "is-down"}`}>
            <line x1={c.x} x2={c.x} y1={c.hi} y2={c.lo} />
            <rect x={c.x - 4} y={Math.min(c.o, c.c)} width="8" height={Math.max(3, Math.abs(c.c - c.o))} rx="1.5" />
          </g>
        ))}
      </svg>
      <section className="ww-verdict ww-verdict--buy wl-ex__verdict" aria-hidden="true">
        <p className="ww-verdict__call verdict">
          <Icon name="up" />
          BUY
        </p>
        <div className="ww-confidence">
          <div className="ww-confidence__track">
            <div className="ww-confidence__fill" style={{ width: "72%" }} />
          </div>
          <span className="body-sm ww-num">72% confidence</span>
        </div>
      </section>
      <ol className="wl-ex__levels" aria-hidden="true">
        {ROW.map((r) => (
          <li key={r.name} className={`ww-levels__row--${r.kind}`}>
            <span className="ww-levels__dot" />
            <span className="body-sm ww-muted">{r.name}</span>
            <span className="figure-sm ww-num">{r.value}</span>
          </li>
        ))}
      </ol>
      <p className="wl-ex__invalid body-sm" aria-hidden="true">
        <Icon name="warning" />
        Invalid if a candle closes below 1.0815.
      </p>
    </figure>
  );
}
