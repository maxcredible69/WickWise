"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Analysis } from "@/lib/types";
import { formatDate, formatPrice, formatRR, formatTime, riskReward } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";
import { Disclaimer } from "./labels";

function VerdictBlock({ a }: { a: Analysis }) {
  const word = a.verdict === "buy" ? "BUY" : a.verdict === "sell" ? "SELL" : "NO TRADE";
  const icon = a.verdict === "buy" ? "up" : a.verdict === "sell" ? "down" : "minus";
  return (
    <section className={`ww-verdict ww-verdict--${a.verdict}`} aria-label="Verdict">
      <h1 className="ww-verdict__call verdict">
        <Icon name={icon} />
        <span>{word}</span>
      </h1>
      <p className="ww-verdict__meta body-sm">
        {a.pair} · {a.timeframe} · analyzed {formatDate(a.createdAt)}, {formatTime(a.createdAt)}
        {a.mode === "deep" ? " · deep analysis" : ""}
      </p>
      <div className="ww-confidence body-sm">
        <span
          className="ww-confidence__track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={a.confidence}
          aria-label="Confidence"
        >
          <span className="ww-confidence__fill" style={{ display: "block", width: `${a.confidence}%` }} />
        </span>
        <span className="ww-num">{a.confidence}% confidence</span>
      </div>
    </section>
  );
}

function LevelsBlock({ a }: { a: Analysis }) {
  if (a.entry === null || a.stopLoss === null) {
    return <p className="body ww-muted">No levels. The chart does not show a clean setup right now.</p>;
  }
  const rows = [
    { kind: "tp", name: "Take profit 2", value: a.tp2 },
    { kind: "tp", name: "Take profit 1", value: a.tp1 },
    { kind: "entry", name: "Entry", value: a.entry },
    { kind: "sl", name: "Stop loss", value: a.stopLoss },
  ]
    .filter((r): r is { kind: string; name: string; value: number } => r.value !== null)
    .sort((x, y) => y.value - x.value);
  const furthest = a.tp2 ?? a.tp1;
  return (
    <div>
      <ol className="ww-levels">
        {rows.map((r) => (
          <li key={r.name} className={`ww-levels__row ww-levels__row--${r.kind}`}>
            <span className="ww-levels__dot" aria-hidden="true" />
            <span className="ww-levels__name body">{r.name}</span>
            <span className="ww-levels__value figure-sm ww-num">{formatPrice(a.pair, r.value)}</span>
          </li>
        ))}
      </ol>
      <p className="ww-levels__rr body-sm ww-num">Risk-reward {formatRR(riskReward(a.entry, a.stopLoss, furthest))}</p>
    </div>
  );
}

export function AnalysisResult({ analysis: a, showImage = true }: { analysis: Analysis; showImage?: boolean }) {
  const store = useStore();
  const router = useRouter();
  const hasLevels = a.verdict !== "none" && a.entry !== null;

  function addToJournal() {
    if (a.journalEntryId) {
      router.push(`/journal/${a.journalEntryId}`);
      return;
    }
    const entry = store.journalFromAnalysis(a.id);
    if (entry) router.push(`/journal/${entry.id}?created=1`);
  }

  return (
    <div className="ww-result-layout">
      <div className="ww-result-main">
        <VerdictBlock a={a} />

        <section className="ww-section">
          <h2 className="title">Levels</h2>
          <LevelsBlock a={a} />
        </section>

        <section className="ww-section">
          <h2 className="title">Key zones</h2>
          <table className="ww-table body-sm">
            <thead>
              <tr className="caption">
                <th>Zone</th>
                <th>Type</th>
                <th className="is-num">Price</th>
              </tr>
            </thead>
            <tbody>
              {a.zones.map((z) => (
                <tr key={z.label}>
                  <td>{z.label}</td>
                  <td className="ww-muted">{z.kind === "support" ? "Support" : z.kind === "resistance" ? "Resistance" : "Reference"}</td>
                  <td className="is-num ww-num">
                    {z.from === z.to ? formatPrice(a.pair, z.from) : `${formatPrice(a.pair, z.from)} – ${formatPrice(a.pair, z.to)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="ww-section">
          <h2 className="title">Reasoning</h2>
          <ul className="ww-reasons body">
            {a.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>

        <section className="ww-section">
          <h2 className="title">Invalid if</h2>
          <p className="body">{a.invalidation}</p>
        </section>

        <section className="ww-section ww-actions-row">
          {hasLevels && (
            <button type="button" className="ww-button ww-button--primary label" onClick={addToJournal}>
              {a.journalEntryId ? "Open journal entry" : "Add to journal"}
            </button>
          )}
          {hasLevels && (
            <Link className="ww-button ww-button--secondary label" href={`/calculator?analysis=${a.id}`}>
              Size this trade
            </Link>
          )}
          <Link className="ww-button ww-button--ghost label" href="/analyze">
            Analyze another chart
          </Link>
        </section>
        <Disclaimer />
      </div>

      {showImage && (
        <aside className="ww-result-aside">
          {a.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ww-chart-img" src={a.imageUrl} alt={`Uploaded chart for ${a.pair}`} />
          ) : (
            <div className="ww-chart-placeholder body-sm ww-subtle">Chart image not stored for this demo analysis.</div>
          )}
          {a.context && (
            <p className="body-sm ww-muted" style={{ marginTop: "var(--space-3)" }}>
              Context: {a.context}
            </p>
          )}
        </aside>
      )}
    </div>
  );
}
