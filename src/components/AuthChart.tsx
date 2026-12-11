import { Icon } from "./Icon";

// Illustrative setup only: a long entry after a sell-off, drawn like a position on a chart.
const P_MAX = 1.094;
const P_MIN = 1.079;
const W = 640;
const H = 380;
const TOP = 16;
const BOTTOM = 24;
const PLOT_RIGHT = 470;
const y = (p: number) => TOP + ((P_MAX - p) / (P_MAX - P_MIN)) * (H - TOP - BOTTOM);

const LEVELS = {
  tp2: 1.0912,
  tp1: 1.0887,
  entry: 1.0842,
  sl: 1.0815,
};

function buildCandles() {
  const deltas = [-20, -15, 8, -25, -18, -30, 10, -22, -12, -28, -15, 12, -20, -30, 8, -10, -20, 18, 22, 12, -8, 16];
  const scale = 0.0000469;
  const end = LEVELS.entry;
  const total = deltas.reduce((a, b) => a + b, 0);
  let price = end - total * scale;
  const floor = LEVELS.sl + 0.0006;
  return deltas.map((d, i) => {
    const open = Math.max(price, floor);
    const close = Math.max(open + d * scale, floor);
    price = close;
    const wick = (6 + ((i * 7) % 9)) * 0.00001 * 4;
    const high = Math.max(open, close) + wick;
    const low = Math.max(Math.min(open, close) - wick * 1.2, LEVELS.sl + 0.0003);
    return { open, close, high, low };
  });
}

const CANDLES = buildCandles();
const STEP = 13;
const X0 = 22;

export function AuthChart() {
  const lastX = X0 + (CANDLES.length - 1) * STEP;
  const zoneX = lastX + 10;
  const rows: Array<[string, number, string]> = [
    ["Take profit 2", LEVELS.tp2, "var(--buy)"],
    ["Take profit 1", LEVELS.tp1, "var(--buy)"],
    ["Entry", LEVELS.entry, "var(--accent)"],
    ["Stop loss", LEVELS.sl, "var(--sell)"],
  ];
  return (
    <figure className="ww-authchart">
      <figcaption className="ww-authchart__head">
        <span className="ww-authchart__verdict">
          <Icon name="up" />
          BUY
        </span>
        <span className="body-sm ww-muted">
          EURUSD · H1 · <span className="ww-num">72%</span> confidence · Example
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Example chart with entry, stop loss and two take profit levels">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={PLOT_RIGHT} y1={TOP + f * (H - TOP - BOTTOM)} y2={TOP + f * (H - TOP - BOTTOM)} style={{ stroke: "var(--line)" }} strokeWidth="1" />
        ))}
        <rect x={zoneX} y={y(LEVELS.tp2)} width={PLOT_RIGHT - zoneX} height={y(LEVELS.entry) - y(LEVELS.tp2)} style={{ fill: "var(--buy-soft)" }} />
        <rect x={zoneX} y={y(LEVELS.entry)} width={PLOT_RIGHT - zoneX} height={y(LEVELS.sl) - y(LEVELS.entry)} style={{ fill: "var(--sell-soft)" }} />
        {CANDLES.map((c, i) => {
          const x = X0 + i * STEP;
          const up = c.close >= c.open;
          const color = up ? "var(--buy)" : "var(--sell)";
          const top = y(Math.max(c.open, c.close));
          const h = Math.max(y(Math.min(c.open, c.close)) - top, 2);
          return (
            <g key={i}>
              <line x1={x} x2={x} y1={y(c.high)} y2={y(c.low)} style={{ stroke: color }} strokeWidth="1.5" />
              <rect x={x - 4} y={top} width="8" height={h} style={{ fill: color }} />
            </g>
          );
        })}
        {rows.map(([name, price, color]) => (
          <g key={name}>
            <line x1="0" x2={PLOT_RIGHT} y1={y(price)} y2={y(price)} style={{ stroke: color }} strokeWidth="1.5" strokeDasharray={name === "Entry" ? undefined : "3 5"} />
            <circle cx={PLOT_RIGHT + 14} cy={y(price)} r="4" style={{ fill: color }} />
            <text x={PLOT_RIGHT + 26} y={y(price) - 3} className="ww-authchart__name">
              {name}
            </text>
            <text x={PLOT_RIGHT + 26} y={y(price) + 13} className="ww-authchart__value ww-num">
              {price.toFixed(5)}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
