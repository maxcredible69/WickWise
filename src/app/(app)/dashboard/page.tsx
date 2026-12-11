"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { computeStats } from "@/lib/journal";
import { formatMoney, formatPrice, formatShortDate, formatTime } from "@/lib/format";
import { UsageMeter } from "@/components/UsageMeter";
import { StatRow } from "@/components/StatRow";
import { VerdictLabel } from "@/components/labels";
import { JournalTable } from "@/components/JournalTable";
import { DAILY_CAP } from "@/lib/types";

export default function DashboardPage() {
  const store = useStore();
  const stats = computeStats(store.journal);
  const recent = store.analyses.slice(0, 5);
  const firstName = store.user?.name.split(" ")[0];

  return (
    <>
      <div className="ww-pagehead">
        <div>
          <h1 className="headline">Welcome back{firstName ? `, ${firstName}` : ""}</h1>
          <p className="body ww-muted">Your recent analyses, journal and usage at a glance.</p>
        </div>
        <div className="ww-pagehead__actions">
          <Link href="/analyze" className="ww-button ww-button--primary ww-button--lg label">
            Analyze chart
          </Link>
        </div>
      </div>

      <section className="ww-section">
        <div className="ww-grid-2">
          <UsageMeter used={store.usage.month} limit={store.limit} resetsAt={store.subscription?.periodEnd} />
          <div>
            <p className="label">Today</p>
            <p className="body-sm ww-muted ww-num" style={{ marginTop: "var(--space-2)" }}>
              {store.usage.today} of {DAILY_CAP} daily fair-use analyses used.
            </p>
          </div>
        </div>
      </section>

      <section className="ww-section">
        <div className="ww-section__head">
          <h2 className="title">Journal stats</h2>
          <Link className="ww-link body-sm" href="/journal">
            Open journal
          </Link>
        </div>
        <StatRow
          items={[
            { label: "Win rate", value: stats.winRate === null ? "–" : `${stats.winRate.toFixed(0)}%`, note: `${stats.wins} wins, ${stats.losses} losses` },
            { label: "Average risk-reward", value: stats.avgRR === null ? "–" : `1 : ${stats.avgRR.toFixed(2)}` },
            { label: "PnL", value: formatMoney(stats.pnl, store.settings.currency, true), note: `${stats.closed} closed trades` },
            { label: "Trades logged", value: stats.total },
          ]}
        />
      </section>

      <section className="ww-section">
        <div className="ww-section__head">
          <h2 className="title">Recent analyses</h2>
          <Link className="ww-link body-sm" href="/history">
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="ww-empty">
            <p className="body">No analyses yet. Upload your first chart to get a verdict.</p>
            <Link href="/analyze" className="ww-button ww-button--secondary label">
              Analyze chart
            </Link>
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
                  <th>
                    <span className="ww-sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {recent.map((a) => (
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
      </section>

      {store.journal.length > 0 && (
        <section className="ww-section">
          <div className="ww-section__head">
            <h2 className="title">Latest trades</h2>
          </div>
          <JournalTable entries={store.journal.slice(0, 4)} currency={store.settings.currency} compact />
        </section>
      )}
    </>
  );
}
