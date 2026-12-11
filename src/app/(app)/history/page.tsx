"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { formatPrice, formatRR, formatShortDate, formatTime, riskReward } from "@/lib/format";
import { SelectField, TextField } from "@/components/Field";
import { VerdictLabel } from "@/components/labels";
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
      <div className="ww-pagehead">
        <div>
          <h1 className="headline">Analysis history</h1>
          <p className="body ww-muted">Every chart you analyzed. Open one to see the full result.</p>
        </div>
      </div>

      <div className="ww-filters">
        <TextField label="Pair" placeholder="EURUSD" value={query} onChange={(e) => setQuery(e.target.value)} />
        <SelectField label="Verdict" value={verdict} onChange={(e) => setVerdict(e.target.value as Verdict | "")}>
          <option value="">All</option>
          <option value="buy">Buy</option>
          <option value="sell">Sell</option>
          <option value="none">No trade</option>
        </SelectField>
        <SelectField label="Timeframe" value={tf} onChange={(e) => setTf(e.target.value)}>
          <option value="">All</option>
          {timeframes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </SelectField>
      </div>

      {rows.length === 0 ? (
        <div className="ww-empty">
          <p className="body">{store.analyses.length === 0 ? "No analyses yet." : "No analyses match these filters."}</p>
          {store.analyses.length === 0 && (
            <Link href="/analyze" className="ww-button ww-button--secondary label">
              Analyze chart
            </Link>
          )}
        </div>
      ) : (
        <div className="ww-table-scroll">
          <table className="ww-table body-sm">
            <thead>
              <tr className="caption">
                <th>Date</th>
                <th>Pair</th>
                <th>Timeframe</th>
                <th>Verdict</th>
                <th className="is-num">Confidence</th>
                <th className="is-num">Entry</th>
                <th className="is-num">Stop</th>
                <th className="is-num">Risk-reward</th>
                <th>Journal</th>
                <th>
                  <span className="ww-sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="ww-num">
                    {formatShortDate(a.createdAt)}, {formatTime(a.createdAt)}
                  </td>
                  <td>{a.pair}</td>
                  <td>{a.timeframe}</td>
                  <td>
                    <VerdictLabel verdict={a.verdict} />
                  </td>
                  <td className="is-num ww-num">{a.confidence}%</td>
                  <td className="is-num ww-num">{formatPrice(a.pair, a.entry)}</td>
                  <td className="is-num ww-num">{formatPrice(a.pair, a.stopLoss)}</td>
                  <td className="is-num ww-num">{formatRR(riskReward(a.entry, a.stopLoss, a.tp2 ?? a.tp1))}</td>
                  <td className="ww-muted">{a.journalEntryId ? "Added" : "–"}</td>
                  <td className="is-num">
                    <Link className="ww-link" href={`/analyze/${a.id}`}>
                      Open<span className="ww-sr-only"> {a.pair} analysis</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
