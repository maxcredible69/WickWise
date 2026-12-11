"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ScanLine } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatPrice, formatRR, formatShortDate, formatTime, riskReward } from "@/lib/format";
import { SelectField, TextField } from "@/components/Field";
import { VerdictLabel } from "@/components/labels";
import { Badge, Card, CardContent, EmptyState, PageHeader } from "@/components/ui";
import type { Verdict } from "@/lib/types";

export default function HistoryPage() {
  const store = useStore();
  const [query, setQuery] = useState("");
  const [verdict, setVerdict] = useState<"" | Verdict>("");
  const [tf, setTf] = useState("");

  const timeframes = useMemo(() => Array.from(new Set(store.analyses.map((a) => a.timeframe))), [store.analyses]);
  const rows = store.analyses.filter(
    (a) => (!query || a.pair.toLowerCase().includes(query.toLowerCase())) && (!verdict || a.verdict === verdict) && (!tf || a.timeframe === tf),
  );

  return (
    <>
      <PageHeader title="History" description="Every chart you analyzed. Open one to see the full result." />

      <Card>
        <CardContent className="ui-form-grid" >
          <TextField label="Pair" placeholder="Search pair…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <SelectField label="Verdict" value={verdict} onChange={(e) => setVerdict(e.target.value as Verdict | "")}>
            <option value="">All verdicts</option>
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
            <option value="none">No trade</option>
          </SelectField>
          <SelectField label="Timeframe" value={tf} onChange={(e) => setTf(e.target.value)}>
            <option value="">All timeframes</option>
            {timeframes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </SelectField>
        </CardContent>
        <CardContent flush>
          {rows.length === 0 ? (
            <EmptyState
              title={store.analyses.length === 0 ? "No analyses yet" : "No results"}
              description={store.analyses.length === 0 ? "Your analyzed charts show up here." : "No analyses match these filters."}
              action={
                store.analyses.length === 0 && (
                  <Link href="/analyze" className="ui-btn ui-btn--outline">
                    <ScanLine /> Analyze chart
                  </Link>
                )
              }
            />
          ) : (
            <div className="ui-table-wrap" style={{ borderTop: "1px solid var(--ui-border)" }}>
              <table className="ui-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Pair</th>
                    <th>Verdict</th>
                    <th className="is-num">Confidence</th>
                    <th className="is-num">Entry</th>
                    <th className="is-num">Stop</th>
                    <th className="is-num">Risk-reward</th>
                    <th>Journal</th>
                    <th>
                      <span className="ui-sr">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => (
                    <tr key={a.id}>
                      <td className="ui-num ui-muted">
                        {formatShortDate(a.createdAt)}, {formatTime(a.createdAt)}
                      </td>
                      <td className="ui-medium">
                        {a.pair} <span className="ui-muted">{a.timeframe}</span>
                      </td>
                      <td>
                        <VerdictLabel verdict={a.verdict} />
                      </td>
                      <td className="is-num">{a.confidence}%</td>
                      <td className="is-num">{formatPrice(a.pair, a.entry)}</td>
                      <td className="is-num">{formatPrice(a.pair, a.stopLoss)}</td>
                      <td className="is-num">{formatRR(riskReward(a.entry, a.stopLoss, a.tp2 ?? a.tp1))}</td>
                      <td>{a.journalEntryId ? <Badge variant="secondary">Added</Badge> : <span className="ui-muted">–</span>}</td>
                      <td className="is-num">
                        <Link className="ui-btn ui-btn--ghost ui-btn--sm" href={`/analyze/${a.id}`}>
                          Open<span className="ui-sr"> {a.pair} analysis</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
