"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookOpen, DollarSign, Download, Percent, Plus, Scale } from "lucide-react";
import { useStore } from "@/lib/store";
import { computeStats, downloadCsv, journalToCsv } from "@/lib/journal";
import { formatMoney } from "@/lib/format";
import { SelectField, TextField } from "@/components/Field";
import { JournalTable } from "@/components/JournalTable";
import { Card, CardContent, EmptyState, PageHeader, StatCard } from "@/components/ui";
import type { Direction, TradeResult } from "@/lib/types";

export default function JournalPage() {
  const store = useStore();
  const [pair, setPair] = useState("");
  const [direction, setDirection] = useState<"" | Direction>("");
  const [result, setResult] = useState<"" | TradeResult>("");

  const entries = useMemo(() => [...store.journal].sort((a, b) => b.date.localeCompare(a.date)), [store.journal]);
  const filtered = entries.filter(
    (e) => (!pair || e.pair.toLowerCase().includes(pair.toLowerCase())) && (!direction || e.direction === direction) && (!result || e.result === result),
  );
  const stats = computeStats(filtered);
  const isFiltered = !!(pair || direction || result);

  return (
    <>
      <PageHeader
        title="Journal"
        description="Stats come from your own entries only."
        actions={
          <>
            <button
              type="button"
              className="ui-btn ui-btn--outline"
              disabled={entries.length === 0}
              onClick={() => downloadCsv(`wickwise-journal-${new Date().toISOString().slice(0, 10)}.csv`, journalToCsv(entries))}
            >
              <Download /> Export CSV
            </button>
            <Link href="/journal/new" className="ui-btn">
              <Plus /> Add trade
            </Link>
          </>
        }
      />

      <div className="ui-grid-4">
        <StatCard label="Win rate" icon={<Percent />} value={stats.winRate === null ? "–" : `${stats.winRate.toFixed(0)}%`} note={`${stats.wins} wins, ${stats.losses} losses`} />
        <StatCard label="Average risk-reward" icon={<Scale />} value={stats.avgRR === null ? "–" : `1 : ${stats.avgRR.toFixed(2)}`} note="Planned, entry to target" />
        <StatCard label="PnL" icon={<DollarSign />} value={formatMoney(stats.pnl, store.settings.currency, true)} note={isFiltered ? "Filtered entries" : "All entries"} />
        <StatCard label="Trades" icon={<BookOpen />} value={stats.total} note={`${stats.total - stats.closed} open`} />
      </div>

      <Card>
        <CardContent className="ui-form-grid">
          <TextField label="Pair" placeholder="Search pair…" value={pair} onChange={(e) => setPair(e.target.value)} />
          <SelectField label="Direction" value={direction} onChange={(e) => setDirection(e.target.value as Direction | "")}>
            <option value="">All directions</option>
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
          </SelectField>
          <SelectField label="Result" value={result} onChange={(e) => setResult(e.target.value as TradeResult | "")}>
            <option value="">All results</option>
            <option value="win">Win</option>
            <option value="loss">Loss</option>
            <option value="breakeven">Breakeven</option>
            <option value="open">Open</option>
          </SelectField>
        </CardContent>
        <CardContent flush>
          {filtered.length === 0 ? (
            <EmptyState
              title={entries.length === 0 ? "Your journal is empty" : "No results"}
              description={entries.length === 0 ? "Add a trade by hand or from an analysis." : "No trades match these filters."}
              action={
                entries.length === 0 ? (
                  <Link href="/journal/new" className="ui-btn ui-btn--outline">
                    <Plus /> Add trade
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="ui-btn ui-btn--outline"
                    onClick={() => {
                      setPair("");
                      setDirection("");
                      setResult("");
                    }}
                  >
                    Clear filters
                  </button>
                )
              }
            />
          ) : (
            <div style={{ borderTop: "1px solid var(--ui-border)" }}>
              <JournalTable entries={filtered} currency={store.settings.currency} />
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
