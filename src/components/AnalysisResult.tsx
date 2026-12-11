"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, BookPlus, Calculator, ChevronRight, CircleAlert, Minus, ScanLine } from "lucide-react";
import type { Analysis } from "@/lib/types";
import { formatDate, formatPrice, formatRR, formatTime, riskReward } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Alert, Badge, Card, CardContent, CardHeader, Progress } from "./ui";
import { Disclaimer } from "./labels";

const DOT: Record<string, string> = { tp: "var(--ui-buy)", entry: "var(--ui-info)", sl: "var(--ui-sell)" };

export function AnalysisResult({ analysis: a }: { analysis: Analysis }) {
  const store = useStore();
  const router = useRouter();
  const hasLevels = a.verdict !== "none" && a.entry !== null && a.stopLoss !== null;
  const word = a.verdict === "buy" ? "BUY" : a.verdict === "sell" ? "SELL" : "NO TRADE";
  const VerdictIcon = a.verdict === "buy" ? ArrowUp : a.verdict === "sell" ? ArrowDown : Minus;

  const levels = [
    { kind: "tp", name: "Take profit 2", value: a.tp2 },
    { kind: "tp", name: "Take profit 1", value: a.tp1 },
    { kind: "entry", name: "Entry", value: a.entry },
    { kind: "sl", name: "Stop loss", value: a.stopLoss },
  ]
    .filter((r): r is { kind: string; name: string; value: number } => r.value !== null)
    .sort((x, y) => y.value - x.value);

  function addToJournal() {
    if (a.journalEntryId) return router.push(`/journal/${a.journalEntryId}`);
    const entry = store.journalFromAnalysis(a.id);
    if (entry) router.push(`/journal/${entry.id}?created=1`);
  }

  return (
    <div className="ui-grid-main">
      <div className="ui-stack">
        <Card>
          <CardContent className="ui-stack">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <Badge variant="outline">{a.pair}</Badge>
              <Badge variant="outline">{a.timeframe}</Badge>
              {a.mode === "deep" && <Badge variant="secondary">Deep analysis</Badge>}
              <span className="ui-xs ui-muted ui-num">
                {formatDate(a.createdAt)}, {formatTime(a.createdAt)}
              </span>
            </div>
            <h1 className={`ui-verdict ui-verdict--${a.verdict}`}>
              <VerdictIcon />
              {word}
            </h1>
            <div style={{ display: "flex", alignItems: "center", gap: 12, maxWidth: 360 }}>
              <Progress value={a.confidence} label="Confidence" small />
              <span className="ui-num ui-medium" style={{ whiteSpace: "nowrap" }}>
                {a.confidence}% confidence
              </span>
            </div>
            <div className="ui-actions" style={{ marginTop: 4 }}>
              {hasLevels && (
                <button type="button" className="ui-btn" onClick={addToJournal}>
                  <BookPlus /> {a.journalEntryId ? "Open journal entry" : "Add to journal"}
                </button>
              )}
              {hasLevels && (
                <Link className="ui-btn ui-btn--outline" href={`/calculator?analysis=${a.id}`}>
                  <Calculator /> Size this trade
                </Link>
              )}
              <Link className="ui-btn ui-btn--ghost" href="/analyze">
                <ScanLine /> New analysis
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="ui-grid-2">
          <Card>
            <CardHeader title="Levels" description={hasLevels ? `Risk-reward ${formatRR(riskReward(a.entry, a.stopLoss, a.tp2 ?? a.tp1))}` : "No clean setup on this chart."} />
            <CardContent flush>
              {hasLevels ? (
                <ul className="ui-levels">
                  {levels.map((l) => (
                    <li key={l.name}>
                      <span className="ui-levels__dot" style={{ background: DOT[l.kind] }} aria-hidden="true" />
                      <span className="ui-levels__name">{l.name}</span>
                      <span className="ui-levels__value">{formatPrice(a.pair, l.value)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ui-muted" style={{ padding: "0 20px 20px" }}>
                  Wait for structure to form, then analyze again.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Key zones" description="Support, resistance and reference levels." />
            <CardContent flush>
              <ul className="ui-levels">
                {a.zones.map((z) => (
                  <li key={z.label}>
                    <span className="ui-levels__name">
                      {z.label}{" "}
                      <span className="ui-xs">· {z.kind === "support" ? "Support" : z.kind === "resistance" ? "Resistance" : "Reference"}</span>
                    </span>
                    <span className="ui-levels__value">
                      {z.from === z.to ? formatPrice(a.pair, z.from) : `${formatPrice(a.pair, z.from)} – ${formatPrice(a.pair, z.to)}`}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader title="Reasoning" />
          <CardContent className="ui-stack">
            <ul className="ui-reasons">
              {a.reasons.map((r) => (
                <li key={r}>
                  <ChevronRight />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
            <Alert variant="warn" title="Invalid if">
              {a.invalidation}
            </Alert>
          </CardContent>
        </Card>
        <Disclaimer />
      </div>

      <Card>
        <CardHeader title="Chart" description={a.context ? `Context: ${a.context}` : undefined} />
        <CardContent>
          {a.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ui-chart-img" src={a.imageUrl} alt={`Uploaded chart for ${a.pair}`} />
          ) : (
            <div className="ui-chart-empty">
              <span>
                <CircleAlert style={{ margin: "0 auto 8px" }} />
                Image not stored for this demo analysis.
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
