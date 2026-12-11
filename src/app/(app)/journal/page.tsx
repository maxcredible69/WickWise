"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { computeStats, downloadCsv, journalToCsv } from "@/lib/journal";
import { formatMoney } from "@/lib/format";
import { SelectField, TextField } from "@/components/Field";
import { JournalTable } from "@/components/JournalTable";
import { StatRow } from "@/components/StatRow";
import type { Direction, TradeResult } from "@/lib/types";

export default function JournalPage() {
  const store = useStore();
  const [pair, setPair] = useState("");
  const [direction, setDirection] = useState<"" | Direction>("");
  const [result, setResult] = useState<"" | TradeResult>("");

  const entries = useMemo(
    () => [...store.journal].sort((a, b) => b.date.localeCompare(a.date)),
    [store.journal],
  );
  const filtered = entries.filter(
    (e) => (!pair || e.pair.toLowerCase().includes(pair.toLowerCase())) && (!direction || e.direction === direction) && (!result || e.result === result),
  );
  const stats = computeStats(filtered);
  const isFiltered = !!(pair || direction || result);

  return (
    <>
      <div className="ww-pagehead">
        <div>
          <h1 className="headline">Your journal</h1>
          <p className="body ww-muted">Stats are calculated from your own entries only.</p>
        </div>
        <div className="ww-pagehead__actions">
          <button
            type="button"
            className="ww-button ww-button--secondary label"
            disabled={entries.length === 0}
            onClick={() => downloadCsv(`wickwise-journal-${new Date().toISOString().slice(0, 10)}.csv`, journalToCsv(entries))}
          >
            Export CSV
          </button>
          <Link href="/journal/new" className="ww-button ww-button--primary label">
            Add trade
          </Link>
        </div>
      </div>

      <section className="ww-section">
        <StatRow
          items={[
            { label: "Win rate", value: stats.winRate === null ? "–" : `${stats.winRate.toFixed(0)}%`, note: `${stats.wins} wins, ${stats.losses} losses` },
            { label: "Average risk-reward", value: stats.avgRR === null ? "–" : `1 : ${stats.avgRR.toFixed(2)}`, note: "Planned, entry to target" },
            { label: "PnL", value: formatMoney(stats.pnl, store.settings.currency, true), note: isFiltered ? "Filtered entries" : "All entries" },
            { label: "Trades", value: stats.total, note: `${stats.total - stats.closed} open` },
          ]}
        />
      </section>

      <div className="ww-filters" style={{ paddingTop: 0 }}>
        <TextField label="Pair" placeholder="EURUSD" value={pair} onChange={(e) => setPair(e.target.value)} />
        <SelectField label="Direction" value={direction} onChange={(e) => setDirection(e.target.value as Direction | "")}>
          <option value="">All</option>
          <option value="buy">Buy</option>
          <option value="sell">Sell</option>
        </SelectField>
        <SelectField label="Result" value={result} onChange={(e) => setResult(e.target.value as TradeResult | "")}>
          <option value="">All</option>
          <option value="win">Win</option>
          <option value="loss">Loss</option>
          <option value="breakeven">Breakeven</option>
          <option value="open">Open</option>
        </SelectField>
        {isFiltered && (
          <button
            type="button"
            className="ww-button ww-button--ghost label"
            onClick={() => {
              setPair("");
              setDirection("");
              setResult("");
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="ww-empty">
          <p className="body">{entries.length === 0 ? "Your journal is empty. Add a trade by hand or from an analysis." : "No trades match these filters."}</p>
          {entries.length === 0 && (
            <Link href="/journal/new" className="ww-button ww-button--secondary label">
              Add trade
            </Link>
          )}
        </div>
      ) : (
        <JournalTable entries={filtered} currency={store.settings.currency} />
      )}
    </>
  );
}
