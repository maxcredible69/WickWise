import Link from "next/link";
import type { JournalEntry } from "@/lib/types";
import { formatMoney, formatPrice, formatShortDate } from "@/lib/format";
import { DirectionLabel, ResultLabel } from "./labels";

export function JournalTable({ entries, currency, compact = false }: { entries: JournalEntry[]; currency: string; compact?: boolean }) {
  return (
    <div className="ui-table-wrap">
      <table className="ui-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Pair</th>
            <th>Direction</th>
            {!compact && <th className="is-num">Entry</th>}
            {!compact && <th className="is-num">Stop</th>}
            {!compact && <th className="is-num">Target</th>}
            <th>Result</th>
            <th className="is-num">PnL</th>
            <th>
              <span className="ui-sr">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id}>
              <td className="ui-num ui-muted">{formatShortDate(e.date)}</td>
              <td className="ui-medium">{e.pair}</td>
              <td>
                <DirectionLabel direction={e.direction} />
              </td>
              {!compact && <td className="is-num">{formatPrice(e.pair, e.entry)}</td>}
              {!compact && <td className="is-num">{formatPrice(e.pair, e.stopLoss)}</td>}
              {!compact && <td className="is-num">{formatPrice(e.pair, e.takeProfit)}</td>}
              <td>
                <ResultLabel result={e.result} />
              </td>
              <td className={`is-num ui-medium ${e.pnl && e.pnl > 0 ? "ui-buy" : e.pnl && e.pnl < 0 ? "ui-sell" : ""}`}>
                {e.pnl === null ? "–" : formatMoney(e.pnl, currency, true)}
              </td>
              <td className="is-num">
                <Link className="ui-btn ui-btn--ghost ui-btn--sm" href={`/journal/${e.id}`}>
                  Edit<span className="ui-sr"> {e.pair} trade</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
