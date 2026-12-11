"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Analysis } from "@/lib/types";
import { formatDate, formatPrice, formatRR, formatTime, riskReward } from "@/lib/format";
import { useStore } from "@/lib/store";
import "../styles/analyze.css";

const ICON = {
  up: "M12 19V5M5 12l7-7 7 7",
  down: "M12 5v14M19 12l-7 7-7-7",
  minus: "M6 12h12",
};
const KIND: Record<string, string> = { support: "Support", resistance: "Resistance", other: "Reference" };
const COLOR: Record<string, string> = { tp: "var(--buy)", entry: "#2457f5", sl: "var(--sell)" };

/** "Invalid if a candle closes..." becomes "A candle closes...": the title already says it. */
function stripInvalidIf(text: string): string {
  const t = text.replace(/^invalid if[:,]?\s*/i, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}


const LABEL_H = 26;

/** Label positions in px: kept near their line, pushed apart so they never overlap. */
function spreadLabels(ys: number[], height: number): number[] {
  const order = ys.map((y, i) => [y, i] as const).sort((a, b) => a[0] - b[0]);
  const out: number[] = new Array(ys.length);
  let prev = -Infinity;
  for (const [y, i] of order) {
    out[i] = Math.max(y, prev + LABEL_H);
    prev = out[i];
  }
  let limit = height - LABEL_H / 2;
  for (let k = order.length - 1; k >= 0; k--) {
    const i = order[k][1];
    if (out[i] > limit) out[i] = limit;
    limit = out[i] - LABEL_H;
  }
  return out;
}

function ChartWithLevels({ a, levels, show }: { a: Analysis; levels: Array<{ key: "tp2" | "tp1" | "entry" | "stopLoss"; kind: string; short: string; value: number }>; show: boolean }) {
  const imgRef = useRef<HTMLImageElement>(null);
  // Rendered picture inside the box (object-fit: contain leaves bars): offset and size in px.
  const [box, setBox] = useState({ left: 0, top: 0, w: 0, h: 0 });

  useEffect(() => {
    const el = imgRef.current;
    if (!el) return;
    const measure = () => {
      const bw = el.clientWidth;
      const bh = el.clientHeight;
      if (!el.naturalWidth || !bw || !bh) return;
      const scale = Math.min(bw / el.naturalWidth, bh / el.naturalHeight);
      const w = el.naturalWidth * scale;
      const h = el.naturalHeight * scale;
      setBox({ left: (bw - w) / 2, top: (bh - h) / 2, w, h });
    };
    measure();
    el.addEventListener("load", measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      el.removeEventListener("load", measure);
      ro.disconnect();
    };
  }, [a.imageUrl]);

  const shown = show && a.overlay ? levels.filter((l) => a.overlay?.[l.key] !== undefined) : [];
  const ys = shown.map((l) => (a.overlay![l.key] as number) * box.h);
  const labelYs = box.h ? spreadLabels(ys, box.h) : ys;

  return (
    <div className="wz-chart">
      <div className="wz-chart__frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={imgRef} src={a.imageUrl!} alt={`Uploaded chart for ${a.pair}`} />
        {box.h > 0 &&
          shown.map((l, i) => (
            <div key={l.key} aria-hidden="true">
              <div className="wz-line" style={{ top: box.top + ys[i], left: box.left, width: box.w, color: COLOR[l.kind] }} />
              <span className="wz-linelabel" style={{ top: box.top + labelYs[i], right: box.left + 8, color: COLOR[l.kind] }}>
                {l.short} {formatPrice(a.pair, l.value)}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}

export function AnalysisResult({ analysis: a }: { analysis: Analysis }) {
  const store = useStore();
  const router = useRouter();
  const [showLevels, setShowLevels] = useState(false);
  const hasLevels = a.verdict !== "none" && a.entry !== null && a.stopLoss !== null;
  const word = a.verdict === "buy" ? "BUY" : a.verdict === "sell" ? "SELL" : "NO TRADE";
  const icon = a.verdict === "buy" ? ICON.up : a.verdict === "sell" ? ICON.down : ICON.minus;

  const levels = [
    { kind: "tp", name: "Take profit 2", short: "TP2", key: "tp2" as const, value: a.tp2 },
    { kind: "tp", name: "Take profit 1", short: "TP1", key: "tp1" as const, value: a.tp1 },
    { kind: "entry", name: "Entry", short: "Entry", key: "entry" as const, value: a.entry },
    { kind: "sl", name: "Stop loss", short: "SL", key: "stopLoss" as const, value: a.stopLoss },
  ]
    .filter((r): r is typeof r & { value: number } => r.value !== null)
    .sort((x, y) => y.value - x.value);

  function addToJournal() {
    if (a.journalEntryId) return router.push(`/journal/${a.journalEntryId}`);
    const entry = store.journalFromAnalysis(a.id);
    if (entry) router.push(`/journal/${entry.id}?created=1`);
  }

  const hasOverlay = hasLevels && !!a.overlay && !!a.imageUrl;

  return (
    <div className="wz-page2">
      <header className="wz-top">
        <div className="wz-top__tags">
          <span className="wz-tag wz-tag--lg wz-tag--strong">{a.pair}</span>
          <span className="wz-tag wz-tag--lg">{a.timeframe}</span>
          <span className="wz-tag wz-tag--lg">
            {formatDate(a.createdAt)}, {formatTime(a.createdAt)}
          </span>
          {a.mode === "deep" && <span className="wz-tag wz-tag--lg">Deep analysis</span>}
        </div>
        <div className="wz-top__buttons">
          <Link className="wz-btn wz-btn--ghost" href="/analyze">
            New analysis
          </Link>
          {hasLevels && (
            <Link className="wz-btn wz-btn--secondary" href={`/calculator?analysis=${a.id}`}>
              Size this trade
            </Link>
          )}
          {hasLevels && (
            <button type="button" className="wz-btn wz-btn--primary" onClick={addToJournal}>
              {a.journalEntryId ? "Open journal entry" : "Add to journal"}
            </button>
          )}
        </div>
      </header>

      <div className="wz-main2">
        <aside className="wd-panel wz-side" aria-label="Result">
          <div className={`wz-verdict__field wz-verdict--${a.verdict} ${a.verdict === "none" ? "is-long" : ""}`}>
            <h1 id="verdict-title" className="wz-verdict__word">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              {word}
            </h1>
            <span className="wz-fieldconf" aria-hidden="true">
              <b>{a.confidence}%</b>
              <small>confidence</small>
            </span>
          </div>
          <div className="wz-conf">
            <span>{a.confidence}% confidence</span>
            <div className="wz-conf__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={a.confidence} aria-label="Confidence">
              <span style={{ width: `${a.confidence}%` }} />
            </div>
          </div>
          <p className="wz-disclaimer">Not financial advice.</p>

          <div className="wz-side__levels">
            <h2 id="levels-title">Levels</h2>
            {hasLevels ? (
              <>
                <ul className="wz-rows">
                  {levels.map((l) => (
                    <li key={l.name}>
                      <span className="wz-dot" style={{ background: COLOR[l.kind] }} aria-hidden="true" />
                      <span className="wz-name">{l.name}</span>
                      <span className="wz-val">{formatPrice(a.pair, l.value)}</span>
                    </li>
                  ))}
                </ul>
                <p className="wz-sub">Risk-reward {formatRR(riskReward(a.entry, a.stopLoss, a.tp2 ?? a.tp1))}</p>
              </>
            ) : (
              <p className="wz-sub">No clean setup on this chart. Wait for structure to form, then analyze again.</p>
            )}
          </div>
        </aside>

        <section className="wd-panel wz-chartpanel" aria-label="Chart">
          {a.context && (
            <p className="wz-ctx">
              <span className="wz-tag wz-tag--lg">Context: {a.context}</span>
            </p>
          )}
          {a.imageUrl ? (
            <ChartWithLevels a={a} levels={hasLevels ? levels : []} show={showLevels} />
          ) : (
            <div className="wz-empty">Image not stored for this demo analysis.</div>
          )}
          {hasOverlay && (
            <label className="wz-toggle">
              <input type="checkbox" checked={showLevels} onChange={(e) => setShowLevels(e.target.checked)} />
              Show levels on chart (approximate)
            </label>
          )}
        </section>
      </div>

      <div className="wz-lower">
        <section className="wd-panel" aria-labelledby="reasoning-title">
          <h2 id="reasoning-title">Reasoning</h2>
          <ul className="wz-reasons">
            {a.reasons.map((r) => (
              <li key={r}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="wd-panel" aria-labelledby="zones-title">
          <h2 id="zones-title">Key zones</h2>
          <ul className="wz-rows">
            {a.zones.map((z) => (
              <li key={z.label}>
                <span className="wz-name">{z.label}</span>
                <span className="wz-tag">{KIND[z.kind]}</span>
                <span className="wz-range">{z.from === z.to ? formatPrice(a.pair, z.from) : `${formatPrice(a.pair, z.from)} – ${formatPrice(a.pair, z.to)}`}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="wz-warn" role="note">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 9v4M12 17h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        </svg>
        <p>
          <b>Invalid if</b> {stripInvalidIf(a.invalidation)}
        </p>
      </div>
    </div>
  );
}
