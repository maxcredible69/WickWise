// Decorative candles from the cover, drawn with theme tokens so they work in dark and light.
const CANDLES: Array<[number, number, number, number, "buy" | "sell"]> = [
  // wickTop, wickBottom, bodyTop, bodyHeight, kind
  [308, 395, 330, 35, "sell"],
  [258, 352, 271, 60, "buy"],
  [231, 316, 247, 58, "buy"],
  [231, 312, 243, 52, "buy"],
  [274, 374, 285, 53, "sell"],
  [233, 333, 263, 40, "buy"],
  [187, 299, 215, 62, "buy"],
  [213, 282, 240, 28, "buy"],
  [189, 264, 216, 35, "buy"],
  [189, 317, 225, 61, "sell"],
  [139, 260, 167, 63, "buy"],
  [189, 280, 216, 32, "sell"],
  [189, 263, 218, 29, "sell"],
  [150, 267, 173, 60, "buy"],
  [128, 236, 152, 63, "buy"],
];

export function CandleArt() {
  return (
    <svg className="ww-hero__art" viewBox="500 100 440 360" role="presentation" aria-hidden="true">
      <line x1="500" y1="440" x2="920" y2="440" style={{ stroke: "var(--line)" }} strokeWidth="1" />
      {CANDLES.map(([wt, wb, bt, bh, kind], i) => {
        const x = 529 + i * 26;
        const color = `var(--${kind})`;
        return (
          <g key={i}>
            <line x1={x} y1={wt} x2={x} y2={wb} style={{ stroke: color }} strokeWidth="2" />
            <rect x={x - 9} y={bt} width="18" height={bh} style={{ fill: color }} />
          </g>
        );
      })}
      <line x1="500" y1="300" x2="920" y2="300" style={{ stroke: "var(--accent)" }} strokeWidth="1.5" strokeDasharray="2 6" />
    </svg>
  );
}
