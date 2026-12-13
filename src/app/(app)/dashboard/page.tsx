"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { computeStats } from "@/lib/journal";
import { formatMoney, formatRR, formatShortDate } from "@/lib/format";
import { EquityCurve, RANGES, type RangeId } from "@/components/EquityCurve";
import type { Analysis, JournalEntry, TradeResult } from "@/lib/types";

// Dashboard in the same look as /login (panels, soft blue shadow). Styles: src/styles/shell.css.

const PATHS = {
  up: "M12 19V5M5 12l7-7 7 7",
  down: "M12 5v14M19 12l-7 7-7-7",
  check: "M5 12.5l4.5 4.5L19 7.5",
  cross: "M6 6l12 12M18 6L6 18",
  minus: "M6 12h12",
};

function Word({ kind, icon, children }: { kind: "buy" | "sell" | "flat"; icon: keyof typeof PATHS; children: ReactNode }) {
  return (
    <span className={`wd-word wd-word--${kind}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={PATHS[icon]} />
      </svg>
      {children}
    </span>
  );
}

const RESULT: Record<TradeResult, { icon: keyof typeof PATHS; label: string; kind: "buy" | "sell" | "flat" }> = {
  win: { icon: "check", label: "Win", kind: "buy" },
  loss: { icon: "cross", label: "Loss", kind: "sell" },
  breakeven: { icon: "minus", label: "Breakeven", kind: "flat" },
  open: { icon: "minus", label: "Open", kind: "flat" },
};

function TradesTable({ trades, currency }: { trades: JournalEntry[]; currency: string }) {
  return (
    <div className="wd-scroll">
      <table className="wd-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Pair</th>
            <th>Direction</th>
            <th>Result</th>
            <th>PnL</th>
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => (
            <tr key={t.id}>
              <td className="is-muted">{formatShortDate(t.date)}</td>
              <td>
                <Link href={`/journal/${t.id}`}>{t.pair}</Link>
              </td>
              <td>
                <Word kind={t.direction} icon={t.direction === "buy" ? "up" : "down"}>
                  {t.direction === "buy" ? "Buy" : "Sell"}
                </Word>
              </td>
              <td>
                <Word kind={RESULT[t.result].kind} icon={RESULT[t.result].icon}>
                  {RESULT[t.result].label}
                </Word>
              </td>
              <td className="wd-money">{t.pnl === null ? "–" : formatMoney(t.pnl, currency, true)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AnalysisRow({ a }: { a: Analysis }) {
  const word = a.verdict === "buy" ? "BUY" : a.verdict === "sell" ? "SELL" : "NO TRADE";
  const icon = a.verdict === "buy" ? "up" : a.verdict === "sell" ? "down" : "minus";
  const kind = a.verdict === "none" ? "flat" : a.verdict;
  return (
    <li>
      <Link href={`/analyze/${a.id}`}>
        <Word kind={kind} icon={icon}>
          {word}
        </Word>
        <b>{a.pair}</b>
        <span className="is-muted wd-list__tf">{a.timeframe}</span>
        <span className="is-muted wd-list__conf">{a.confidence}%</span>
      </Link>
    </li>
  );
}

export default function DashboardPage() {
  const store = useStore();
  const currency = store.settings.currency;
  const [range, setRange] = useState<RangeId>("1M");
  const r = RANGES.find((x) => x.id === range)!;

  // Stats and chart share one period: the selected range.
  const inRange = useMemo(() => {
    const from = Number.isFinite(r.days) ? Date.now() - r.days * 86_400_000 : -Infinity;
    return store.journal.filter((e) => new Date(e.date).getTime() >= from);
  }, [store.journal, r.days]);
  const stats = computeStats(inRange);
  // Calendar week, Monday first.
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const thisWeek = store.journal.filter((e) => new Date(e.date).getTime() >= weekStart.getTime());
  const weekOpen = thisWeek.filter((e) => e.result === "open").length;
  const trades = [...store.journal].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const analyses = store.analyses.slice(0, 5);

  return (
    <div className="wd-dash">
      <header className="wd-head">
        <div>
          <h1>Dashboard</h1>
          <p>{r.phrase}</p>
        </div>
        <Link href="/analyze" className="wd-btn">
          Analyze chart
        </Link>
      </header>

      <section className="wd-panel" aria-label="Performance">
        <dl className="wd-stats">
          <div>
            <dt>Win rate</dt>
            <dd className="wd-stats__value">{stats.winRate === null ? "–" : `${stats.winRate.toFixed(0)}%`}</dd>
            <dd className="wd-stats__note">
              {stats.wins} wins, {stats.losses} losses
            </dd>
          </div>
          <div>
            <dt>Avg. risk-reward</dt>
            <dd className="wd-stats__value">{stats.avgRR === null ? "–" : formatRR(stats.avgRR)}</dd>
            <dd className="wd-stats__note">Planned, entry to target</dd>
          </div>
          <div>
            <dt>PnL</dt>
            <dd className="wd-stats__value">{formatMoney(stats.pnl, currency, true).replace(".00", "")}</dd>
            <dd className="wd-stats__note">{stats.closed} closed trades</dd>
          </div>
          <div>
            <dt>Trades this week</dt>
            <dd className="wd-stats__value">{thisWeek.length}</dd>
            <dd className="wd-stats__note">{weekOpen} still open</dd>
          </div>
        </dl>
        <EquityCurve entries={store.journal} currency={currency} range={range} onRangeChange={setRange} />
      </section>

      <div className={analyses.length > 0 ? "wd-split" : undefined}>
        <section className="wd-panel" aria-labelledby="trades-title">
          <div className="wd-panel__head">
            <h2 id="trades-title">Recent trades</h2>
            <Link href="/journal">Open journal</Link>
          </div>
          {trades.length === 0 ? (
            <p className="wd-empty">
              No trades yet. <Link href="/journal/new">Add a trade</Link>
            </p>
          ) : (
            <TradesTable trades={trades} currency={currency} />
          )}
        </section>

        {analyses.length > 0 && (
          <section className="wd-panel" aria-labelledby="analyses-title">
            <div className="wd-panel__head">
              <h2 id="analyses-title">Recent analyses</h2>
              <Link href="/history">History</Link>
            </div>
            <ul className="wd-list">
              {analyses.map((a) => (
                <AnalysisRow key={a.id} a={a} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
