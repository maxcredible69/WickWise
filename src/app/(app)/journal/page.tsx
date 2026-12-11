"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { computeStats, downloadCsv, formatR, journalToCsv, realizedR } from "@/lib/journal";
import { formatMoney, formatPrice, formatRR, formatShortDate, riskReward } from "@/lib/format";
import type { Direction, JournalEntry, TradeResult } from "@/lib/types";
import "../../../styles/history.css";
import "../../../styles/journal.css";

const PAGE = 25;
const DAY = 86_400_000;
const RANGES = [
  { id: "all", label: "All time", days: 0 },
  { id: "30", label: "30 days", days: 30 },
  { id: "7", label: "7 days", days: 7 },
] as const;

const P = { up: "M12 19V5M5 12l7-7 7 7", down: "M12 5v14M19 12l-7 7-7-7", minus: "M6 12h12", check: "M5 12.5l4.5 4.5L19 7.5", cross: "M6 6l12 12M18 6L6 18", clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z", chevron: "M9 5l7 7-7 7", close: "M6 6l12 12M18 6L6 18" };

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function ResultBadge({ result }: { result: TradeResult }) {
  const m = {
    win: { cls: "buy", icon: P.check, word: "Win" },
    loss: { cls: "sell", icon: P.cross, word: "Loss" },
    breakeven: { cls: "none", icon: P.minus, word: "Breakeven" },
    open: { cls: "open", icon: P.clock, word: "Open" },
  }[result];
  return (
    <span className={`wh-badge wh-badge--${m.cls}`}>
      <Icon d={m.icon} />
      {m.word}
    </span>
  );
}

function DirectionBadge({ direction }: { direction: Direction }) {
  return (
    <span className={`wh-badge wh-badge--${direction === "buy" ? "buy" : "sell"}`}>
      <Icon d={direction === "buy" ? P.up : P.down} />
      {direction === "buy" ? "Buy" : "Sell"}
    </span>
  );
}

type SortKey = "date" | "pair" | "direction" | "entry" | "stop" | "target" | "result" | "r" | "pnl";
const COLS: Array<{ key: SortKey; label: string; num?: boolean }> = [
  { key: "date", label: "Date" },
  { key: "pair", label: "Pair" },
  { key: "direction", label: "Direction" },
  { key: "entry", label: "Entry", num: true },
  { key: "stop", label: "Stop", num: true },
  { key: "target", label: "Target", num: true },
  { key: "result", label: "Result" },
  { key: "r", label: "R", num: true },
  { key: "pnl", label: "PnL", num: true },
];

function sortValue(e: JournalEntry, k: SortKey): string | number {
  switch (k) {
    case "date": return e.date;
    case "pair": return e.pair;
    case "direction": return e.direction;
    case "entry": return e.entry;
    case "stop": return e.stopLoss;
    case "target": return e.takeProfit;
    case "result": return e.result;
    case "r": return realizedR(e) ?? -Infinity;
    case "pnl": return e.pnl ?? -Infinity;
  }
}

function Drawer({ entry, currency, onClose }: { entry: JournalEntry; currency: string; onClose: () => void }) {
  const store = useStore();
  const [notes, setNotes] = useState(entry.notes);
  const [confirm, setConfirm] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const r = realizedR(entry);
  const rr = riskReward(entry.entry, entry.stopLoss, entry.takeProfit);

  useEffect(() => {
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  const fields: Array<[string, string]> = [
    ["Date", formatShortDate(entry.date)],
    ["Entry", formatPrice(entry.pair, entry.entry)],
    ["Stop loss", formatPrice(entry.pair, entry.stopLoss)],
    ["Target", formatPrice(entry.pair, entry.takeProfit)],
    ["Planned risk-reward", formatRR(rr)],
    ["Result in R", formatR(r)],
    ["PnL", entry.pnl === null ? "–" : formatMoney(entry.pnl, currency, true)],
    ["Source", entry.analysisId ? "From an analysis" : "Logged by hand"],
  ];

  return (
    <div className="wj-drawer-wrap">
      <div className="wj-scrim" onClick={onClose} />
      <aside className="wj-drawer" role="dialog" aria-modal="true" aria-label={`${entry.pair} trade`}>
        <header>
          <div>
            <h2>{entry.pair}</h2>
            <div className="wj-drawer__badges">
              <DirectionBadge direction={entry.direction} />
              <ResultBadge result={entry.result} />
            </div>
          </div>
          <button ref={closeRef} type="button" className="wj-x" onClick={onClose} aria-label="Close">
            <Icon d={P.close} />
          </button>
        </header>
        <dl className="wj-fields">
          {fields.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <label className="wj-notes">
          <span>Notes</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What did you see, what did you do?" rows={5} />
        </label>
        <div className="wj-drawer__actions">
          <button type="button" className="wh-more" disabled={notes === entry.notes} onClick={() => store.updateJournalEntry(entry.id, { notes })}>
            Save notes
          </button>
          {entry.analysisId && (
            <Link className="wj-link" href={`/analyze/${entry.analysisId}`}>
              Open analysis
            </Link>
          )}
          <Link className="wj-link" href={`/journal/${entry.id}`}>
            Edit details
          </Link>
        </div>
        <footer>
          {confirm ? (
            <div className="wj-confirm">
              <span>Delete this trade? It also leaves your stats.</span>
              <button type="button" className="wh-more" onClick={() => setConfirm(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="wj-danger"
                onClick={() => {
                  store.deleteJournalEntry(entry.id);
                  onClose();
                }}
              >
                Delete
              </button>
            </div>
          ) : (
            <button type="button" className="wj-delete" onClick={() => setConfirm(true)}>
              Delete trade
            </button>
          )}
        </footer>
      </aside>
    </div>
  );
}

export default function JournalPage() {
  const store = useStore();
  const currency = store.settings.currency;
  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState<"" | Direction>("");
  const [result, setResult] = useState<"" | TradeResult>("");
  const [range, setRange] = useState<(typeof RANGES)[number]["id"]>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "date", dir: "desc" });
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const days = RANGES.find((r) => r.id === range)?.days ?? 0;
    const from = days ? Date.now() - days * DAY : 0;
    const list = store.journal.filter(
      (e) => (!query || e.pair.toLowerCase().includes(query.trim().toLowerCase())) && (!direction || e.direction === direction) && (!result || e.result === result) && new Date(e.date).getTime() >= from,
    );
    const m = sort.dir === "asc" ? 1 : -1;
    return list.sort((a, b) => {
      const x = sortValue(a, sort.key);
      const y = sortValue(b, sort.key);
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return c * m || b.date.localeCompare(a.date);
    });
  }, [store.journal, query, direction, result, range, sort]);

  const stats = computeStats(filtered);
  const rows = filtered.slice(0, shown);
  const active = !!(query || direction || result || range !== "all");
  const none = store.journal.length === 0;
  const open = store.journal.find((e) => e.id === openId) ?? null;
  const decided = stats.wins + stats.losses;

  const touch = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setShown(PAGE);
  };
  function reset() {
    setQuery("");
    setDirection("");
    setResult("");
    setRange("all");
    setShown(PAGE);
  }
  function sortBy(key: SortKey) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "pair" || key === "direction" || key === "result" ? "asc" : "desc" }));
  }

  return (
    <div className="wh">
      <header className="wd-head">
        <div>
          <h1>Journal</h1>
          <p>Stats come from your own entries only.</p>
        </div>
        <div className="wj-actions">
          <button type="button" className="wj-btn2" disabled={none} onClick={() => downloadCsv(`wickwise-journal-${new Date().toISOString().slice(0, 10)}.csv`, journalToCsv(store.journal))}>
            Export CSV
          </button>
          <Link href="/journal/new" className="wd-btn">
            Add trade
          </Link>
        </div>
      </header>

      {none ? (
        <section className="wd-panel wh-panel" aria-label="Trades">
          <div className="wh-empty">
            <p>No trades yet. Analyze a chart and add it, or add a trade manually.</p>
            <div className="wj-actions">
              <Link href="/analyze" className="wd-btn">
                Analyze a chart
              </Link>
              <Link href="/journal/new" className="wj-btn2">
                Add trade
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="wd-panel" aria-label="Performance">
            <dl className="wd-stats wj-stats">
              <div>
                <dt>Win rate</dt>
                <dd className="wd-stats__value">{stats.winRate === null ? "–" : `${stats.winRate.toFixed(0)}%`}</dd>
                <dd className="wd-stats__note">
                  {stats.wins} wins, {stats.losses} losses
                </dd>
              </div>
              <div>
                <dt>Avg. risk-reward</dt>
                <dd className="wd-stats__value">{stats.avgRR === null ? "–" : `1 : ${stats.avgRR.toFixed(2)}`}</dd>
                <dd className="wd-stats__note">Planned, entry to target</dd>
              </div>
              <div>
                <dt>PnL</dt>
                <dd className="wd-stats__value">{formatMoney(stats.pnl, currency, true).replace(".00", "")}</dd>
                <dd className="wd-stats__note">{active ? "Filtered trades" : "All trades"}</dd>
              </div>
              <div>
                <dt>Trades</dt>
                <dd className="wd-stats__value">{stats.total}</dd>
                <dd className="wd-stats__note">
                  {decided} closed · {stats.open} open · {stats.breakeven} breakeven
                </dd>
              </div>
            </dl>
          </section>

          <section className="wd-panel wh-panel" aria-label="Trades">
            <div className="wh-filters">
              <input type="search" aria-label="Search pair" placeholder="Search pair" value={query} onChange={(e) => touch(setQuery)(e.target.value)} />
              <select aria-label="Direction" value={direction} onChange={(e) => touch(setDirection)(e.target.value as Direction | "")}>
                <option value="">All directions</option>
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
              </select>
              <select aria-label="Result" value={result} onChange={(e) => touch(setResult)(e.target.value as TradeResult | "")}>
                <option value="">All results</option>
                <option value="win">Win</option>
                <option value="loss">Loss</option>
                <option value="breakeven">Breakeven</option>
                <option value="open">Open</option>
              </select>
              <select aria-label="Date range" value={range} onChange={(e) => touch(setRange)(e.target.value as typeof range)}>
                {RANGES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
              {active && (
                <button type="button" className="wh-reset" onClick={reset}>
                  Reset
                </button>
              )}
              <span className="wh-count" role="status">
                {filtered.length} {filtered.length === 1 ? "trade" : "trades"}
              </span>
            </div>

            {filtered.length === 0 ? (
              <div className="wh-empty">
                <p>No trades match these filters.</p>
                <button type="button" className="wh-more" onClick={reset}>
                  Reset filters
                </button>
              </div>
            ) : (
              <>
                <div className="wh-scroll">
                  <div className="wh-inner wj-inner">
                    <div className="wj-cols" role="row">
                      {COLS.map((c) => (
                        <span key={c.key} className={`${c.num ? "wh-r" : ""} ${c.key === "result" ? "wj-resh" : ""}`} aria-sort={sort.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                          <button type="button" className="wj-sort" onClick={() => sortBy(c.key)}>
                            {c.label}
                            <span className="wj-arrow" aria-hidden="true">
                              {sort.key === c.key ? (sort.dir === "asc" ? "↑" : "↓") : ""}
                            </span>
                          </button>
                        </span>
                      ))}
                      <span />
                    </div>
                    <ul className="wj-list">
                      {rows.map((e) => (
                        <li key={e.id}>
                          <button type="button" className="wj-row" onClick={() => setOpenId(e.id)} aria-label={`${e.pair} ${e.direction} trade, ${e.result}. Open details`}>
                            <span className="wj-date">{formatShortDate(e.date)}</span>
                            <span className="wj-pair">
                              <b>{e.pair}</b>
                            </span>
                            <span className="wj-dir">
                              <DirectionBadge direction={e.direction} />
                            </span>
                            <span className="wh-r" data-label="Entry">{formatPrice(e.pair, e.entry)}</span>
                            <span className="wh-r" data-label="Stop">{formatPrice(e.pair, e.stopLoss)}</span>
                            <span className="wh-r" data-label="Target">{formatPrice(e.pair, e.takeProfit)}</span>
                            <span className="wj-res">
                              <ResultBadge result={e.result} />
                            </span>
                            <span className="wh-r" data-label="R">{formatR(realizedR(e))}</span>
                            <span className={`wh-r wj-pnl ${e.pnl && e.pnl > 0 ? "is-pos" : e.pnl && e.pnl < 0 ? "is-neg" : ""}`} data-label="PnL">
                              {e.pnl === null ? "–" : formatMoney(e.pnl, currency, true)}
                            </span>
                            <span className="wh-chev" aria-hidden="true">
                              <Icon d={P.chevron} />
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {filtered.length > shown && (
                  <div className="wh-footer">
                    <button type="button" className="wh-more" onClick={() => setShown((n) => n + PAGE)}>
                      Load more
                    </button>
                    <span>
                      Showing {rows.length} of {filtered.length}
                    </span>
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}

      {open && <Drawer key={open.id} entry={open} currency={currency} onClose={() => setOpenId(null)} />}
    </div>
  );
}
