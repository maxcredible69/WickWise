"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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

export function AnalysisResult({ analysis: a }: { analysis: Analysis }) {
  const store = useStore();
  const router = useRouter();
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

  return (
    <div className="wz-result">
      <div className="wz-stack">
        <section className="wd-panel" aria-labelledby="verdict-title">
          <div className="wz-meta">
            <b>{a.pair}</b>
            <span>{a.timeframe}</span>
            {a.mode === "deep" && <span className="wz-tag">Deep analysis</span>}
            <span>
              {formatDate(a.createdAt)}, {formatTime(a.createdAt)}
            </span>
          </div>
          <div className="wz-verdict">
            <h1 id="verdict-title" className={`wz-verdict__field wz-verdict--${a.verdict}`} style={{ margin: 0 }}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              {word}
            </h1>
            <div className="wz-conf">
              <span>{a.confidence}% confidence</span>
              <div className="wz-conf__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={a.confidence} aria-label="Confidence">
                <span style={{ width: `${a.confidence}%` }} />
              </div>
            </div>
          </div>
          <p className="wz-disclaimer">Not financial advice.</p>
          <div className="wz-buttons">
            {hasLevels && (
              <button type="button" className="wz-btn wz-btn--primary" onClick={addToJournal}>
                {a.journalEntryId ? "Open journal entry" : "Add to journal"}
              </button>
            )}
            {hasLevels && (
              <Link className="wz-btn wz-btn--secondary" href={`/calculator?analysis=${a.id}`}>
                Size this trade
              </Link>
            )}
            <Link className="wz-btn wz-btn--ghost" href="/analyze">
              New analysis
            </Link>
          </div>
        </section>

        <div className="wz-pair">
          <section className="wd-panel" aria-labelledby="levels-title">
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
          <div className="wz-invalid">
            <h3>Invalid if</h3>
            <p>{stripInvalidIf(a.invalidation)}</p>
          </div>
        </section>
      </div>

      <section className="wd-panel wz-chart" aria-labelledby="chart-title">
        <h2 id="chart-title">Chart</h2>
        {a.context && <p className="wz-sub">Context: {a.context}</p>}
        {a.imageUrl ? (
          <div className="wz-chart__wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.imageUrl} alt={`Uploaded chart for ${a.pair}`} />
            {hasLevels &&
              a.overlay &&
              levels.map((l) =>
                a.overlay?.[l.key] === undefined ? null : (
                  <div key={l.key} className="wz-line" style={{ top: `${a.overlay[l.key]! * 100}%`, color: COLOR[l.kind] }} aria-hidden="true">
                    <span>
                      {l.short} {formatPrice(a.pair, l.value)}
                    </span>
                  </div>
                ),
              )}
          </div>
        ) : (
          <div className="wz-empty">Image not stored for this demo analysis.</div>
        )}
      </section>
    </div>
  );
}
