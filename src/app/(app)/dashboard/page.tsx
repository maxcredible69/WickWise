"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { computeStats } from "@/lib/journal";
import { formatMoney, formatShortDate } from "@/lib/format";
import { Icon } from "@/components/Icon";
import { EquityCurve } from "@/components/EquityCurve";
import type { Analysis, JournalEntry, TradeResult } from "@/lib/types";

// Dashboard strictly from design-system/: hairlines and spacing, no cards, ww- components, accent as the only brand colour.

const today = () => new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

function Direction({ d }: { d: "buy" | "sell" }) {
  return (
    <span className={`ww-dir ww-dir--${d}`}>
      <Icon name={d === "buy" ? "up" : "down"} /> {d === "buy" ? "Buy" : "Sell"}
    </span>
  );
}

const RESULT: Record<TradeResult, { icon: "check" | "cross" | "minus"; label: string; cls: string }> = {
  win: { icon: "check", label: "Win", cls: "ww-result--win" },
  loss: { icon: "cross", label: "Loss", cls: "ww-result--loss" },
  breakeven: { icon: "minus", label: "Breakeven", cls: "ww-result--be" },
  open: { icon: "minus", label: "Open", cls: "ww-result--be" },
};

function Result({ r }: { r: TradeResult }) {
  const x = RESULT[r];
  return (
    <span className={`ww-result ${x.cls}`}>
      <Icon name={x.icon} /> {x.label}
    </span>
  );
}

function TradesTable({ trades, currency }: { trades: JournalEntry[]; currency: string }) {
  return (
    <div className="ww-table-scroll">
      <table className="ww-table body-sm">
        <thead>
          <tr className="caption">
            <th>Date</th>
            <th>Pair</th>
            <th>Direction</th>
            <th>Result</th>
            <th className="is-num">PnL</th>
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => (
            <tr key={t.id}>
              <td className="ww-num ww-muted">{formatShortDate(t.date)}</td>
              <td>
                <Link className="ww-link" href={`/journal/${t.id}`}>
                  {t.pair}
                </Link>
              </td>
              <td>
                <Direction d={t.direction} />
              </td>
              <td>
                <Result r={t.result} />
              </td>
              <td className="is-num ww-num">{t.pnl === null ? "–" : formatMoney(t.pnl, currency, true)}</td>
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
  const cls = a.verdict === "none" ? "ww-muted" : `ww-dir--${a.verdict}`;
  return (
    <li>
      <Link href={`/analyze/${a.id}`} className="ui-dash-verdict">
        <span className={`ww-dir label ${cls}`} style={{ fontWeight: 700 }}>
          <Icon name={icon} /> {word}
        </span>
        <span className="body-sm">{a.pair}</span>
        <span className="body-sm ww-muted">{a.timeframe}</span>
        <span className="body-sm ww-muted ww-num ui-dash-verdict__conf">{a.confidence}%</span>
      </Link>
    </li>
  );
}

export default function DashboardPage() {
  const store = useStore();
  const hasPlan = store.subscription?.status === "active";
  const currency = store.settings.currency;

  if (!hasPlan) {
    // No free tier: without a plan the dashboard shows one request to choose a plan.
    return (
      <div className="ui-dash">
        <header className="ui-dash__head">
          <div>
            <h1 className="headline">Dashboard</h1>
            <p className="body-sm ww-muted">{today()}</p>
          </div>
        </header>
        <section className="ui-dash__locked">
          <p className="subtitle">Choose a plan to start using Wickwise.</p>
          <p className="body ww-muted">Pro and Ultra include chart analysis, the journal with stats and the risk calculator.</p>
          <Link href="/billing" className="ww-button ww-button--primary ww-button--lg label">
            Choose a plan
          </Link>
        </section>
      </div>
    );
  }

  const stats = computeStats(store.journal);
  const trades = [...store.journal].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const analyses = store.analyses.slice(0, 5);

  return (
    <div className="ui-dash">
      <header className="ui-dash__head">
        <div>
          <h1 className="headline">Dashboard</h1>
          <p className="body-sm ww-muted">{today()}</p>
        </div>
        <Link href="/analyze" className="ww-button ww-button--primary label">
          Analyze chart
        </Link>
      </header>

      <dl className="ui-dash-stats">
        <div>
          <dt className="caption ww-muted">Win rate</dt>
          <dd className="figure ww-num">{stats.winRate === null ? "–" : `${stats.winRate.toFixed(0)}%`}</dd>
          <dd className="caption ww-muted">
            {stats.wins} wins, {stats.losses} losses
          </dd>
        </div>
        <div>
          <dt className="caption ww-muted">Avg. risk-reward</dt>
          <dd className="figure ww-num">{stats.avgRR === null ? "–" : `1 : ${stats.avgRR.toFixed(2)}`}</dd>
          <dd className="caption ww-muted">Planned, entry to target</dd>
        </div>
        <div>
          <dt className="caption ww-muted">PnL</dt>
          <dd className="figure ww-num">{formatMoney(stats.pnl, currency, true)}</dd>
          <dd className="caption ww-muted">{stats.closed} closed trades</dd>
        </div>
        <div>
          <dt className="caption ww-muted">Open trades</dt>
          <dd className="figure ww-num">{stats.total - stats.closed}</dd>
          <dd className="caption ww-muted">{stats.total} logged in total</dd>
        </div>
      </dl>

      <EquityCurve entries={store.journal} currency={currency} />

      <div className="ui-dash__split">
        <section aria-labelledby="trades-title">
          <div className="ui-dash__sechead">
            <h2 id="trades-title" className="title">
              Recent trades
            </h2>
            <Link className="ww-link body-sm" href="/journal">
              Open journal
            </Link>
          </div>
          {trades.length === 0 ? (
            <p className="body-sm ww-muted">
              No trades yet.{" "}
              <Link className="ww-link" href="/journal/new">
                Add a trade
              </Link>
            </p>
          ) : (
            <TradesTable trades={trades} currency={currency} />
          )}
        </section>

        <section aria-labelledby="analyses-title">
          <div className="ui-dash__sechead">
            <h2 id="analyses-title" className="title">
              Recent analyses
            </h2>
            {analyses.length > 0 && (
              <Link className="ww-link body-sm" href="/history">
                History
              </Link>
            )}
          </div>
          {analyses.length === 0 ? (
            <p className="body-sm ww-muted">
              No analyses yet.{" "}
              <Link className="ww-link" href="/analyze">
                Analyze a chart
              </Link>
            </p>
          ) : (
            <ul className="ui-dash-verdicts">
              {analyses.map((a) => (
                <AnalysisRow key={a.id} a={a} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
