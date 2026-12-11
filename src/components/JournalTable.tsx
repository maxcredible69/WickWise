import Link from "next/link";
import type { JournalEntry } from "@/lib/types";
import { formatMoney, formatPrice, formatShortDate } from "@/lib/format";
import { DirectionLabel, ResultLabel } from "./labels";

export function JournalTable({ entries, currency, compact = false }: { entries: JournalEntry[]; currency: string; compact?: boolean }) {
  return (
    <div className="ww-table-scroll">
      <table className="ww-table body-sm">
        <thead>
          <tr className="caption">
            <th>Date</th>
            <th>Pair</th>
            <th>Direction</th>
            {!compact && <th className="is-num">Entry</th>}
            {!compact && <th className="is-num">Stop</th>}
            {!compact && <th className="is-num">Target</th>}
            <th>Result</th>
            <th className="is-num">PnL</th>
            <th>
              <span className="ww-sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id}>
              <td className="ww-num">{formatShortDate(e.date)}</td>
              <td>{e.pair}</td>
              <td>
                <DirectionLabel direction={e.direction} />
              </td>
              {!compact && <td className="is-num ww-num">{formatPrice(e.pair, e.entry)}</td>}
              {!compact && <td className="is-num ww-num">{formatPrice(e.pair, e.stopLoss)}</td>}
              {!compact && <td className="is-num ww-num">{formatPrice(e.pair, e.takeProfit)}</td>}
              <td>
                <ResultLabel result={e.result} />
              </td>
              <td className="is-num ww-num">{e.pnl === null ? "–" : formatMoney(e.pnl, currency, true)}</td>
              <td className="is-num">
                <Link className="ww-link" href={`/journal/${e.id}`}>
                  Edit<span className="ww-sr-only"> {e.pair} trade</span>
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
