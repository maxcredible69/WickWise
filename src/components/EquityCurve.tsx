"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { JournalEntry } from "@/lib/types";
import { formatDate, formatMoney, formatShortDate } from "@/lib/format";

const RANGES = [
  { id: "1W", label: "1W", days: 7 },
  { id: "1M", label: "1M", days: 30 },
  { id: "3M", label: "3M", days: 90 },
  { id: "ALL", label: "All", days: Infinity },
] as const;
type RangeId = (typeof RANGES)[number]["id"];

interface Point {
  date: string;
  equity: number;
  trade: number | null; // PnL of the trade that closed here; null for the period's starting point
  pair?: string;
}

const H = 240;
const PAD = { top: 12, right: 12, bottom: 28, left: 64 };

/** Round tick step: 1, 2, 2.5 or 5 times a power of ten. */
function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const raw = (max - min) / count;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.001; v += step) ticks.push(Math.round(v * 100) / 100);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

/** Cumulative PnL of closed trades. Each window starts from the equity reached before it. */
function buildSeries(entries: JournalEntry[], days: number): Point[] {
  const closed = entries.filter((e) => e.result !== "open" && e.pnl !== null).sort((a, b) => a.date.localeCompare(b.date));
  const from = Number.isFinite(days) ? Date.now() - days * 86_400_000 : -Infinity;
  let equity = 0;
  const before: number[] = [];
  const points: Point[] = [];
  for (const e of closed) {
    const t = new Date(e.date).getTime();
    equity += e.pnl ?? 0;
    if (t < from) before.push(equity);
    else points.push({ date: e.date, equity, trade: e.pnl, pair: e.pair });
  }
  const startEquity = before.length ? before[before.length - 1] : 0;
  const startDate = Number.isFinite(from) ? new Date(from).toISOString() : points[0] ? new Date(new Date(points[0].date).getTime() - 86_400_000).toISOString() : null;
  return startDate && points.length ? [{ date: startDate, equity: startEquity, trade: null }, ...points] : points;
}

export function EquityCurve({ entries, currency }: { entries: JournalEntry[]; currency: string }) {
  const [range, setRange] = useState<RangeId>("1M");
  const [width, setWidth] = useState(720);
  const [hover, setHover] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const days = RANGES.find((r) => r.id === range)!.days;
  const series = useMemo(() => buildSeries(entries, days), [entries, days]);

  const plotW = width - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const values = series.map((p) => p.equity);
  const ticks = niceTicks(Math.min(0, ...values), Math.max(0, ...values));
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];
  const t0 = series.length ? new Date(series[0].date).getTime() : 0;
  const t1 = series.length ? new Date(series[series.length - 1].date).getTime() : 1;
  const x = (d: string) => PAD.left + (t1 === t0 ? plotW / 2 : ((new Date(d).getTime() - t0) / (t1 - t0)) * plotW);
  const y = (v: number) => PAD.top + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;
  const path = series.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p.equity).toFixed(1)}`).join(" ");

  const last = series[series.length - 1];
  const change = series.length > 1 ? last.equity - series[0].equity : 0;
  const hp = hover !== null ? series[hover] : null;

  function onMove(e: React.PointerEvent<SVGRectElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left + PAD.left;
    let best = 0;
    series.forEach((p, i) => {
      if (Math.abs(x(p.date) - px) < Math.abs(x(series[best].date) - px)) best = i;
    });
    setHover(best);
  }

  return (
    <section className="ui-equity" aria-labelledby="equity-title">
      <div className="ui-equity__head">
        <div>
          <h2 id="equity-title" className="title">
            Equity
          </h2>
          <p className="caption ww-muted">Cumulative PnL of closed journal trades</p>
        </div>
        <div className="ww-tabs ui-equity__tabs" role="tablist" aria-label="Time range">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={range === r.id}
              className="ww-tab label"
              onClick={() => {
                setRange(r.id);
                setHover(null);
              }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {series.length > 1 && (
        <p className="ui-equity__change body-sm ww-muted">
          <span className="ww-num" style={{ color: "var(--ink)" }}>{formatMoney(change, currency, true)}</span> in this period
        </p>
      )}

      <div className="ui-equity__plot" ref={boxRef}>
        {series.length < 2 ? (
          <p className="body-sm ww-muted ui-equity__empty">No closed trades in this period.</p>
        ) : (
          <>
            <svg width={width} height={H} role="img" aria-label={`Equity curve from ${formatDate(series[0].date)} to ${formatDate(last.date)}, ending at ${formatMoney(last.equity, currency, true)}.`}>
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--line-strong)" : "var(--line)"} strokeWidth="1" />
                  <text x={PAD.left - 12} y={y(t)} dy="0.32em" textAnchor="end" className="ui-equity__tick">
                    {formatMoney(t, currency).replace(".00", "")}
                  </text>
                </g>
              ))}
              {[series[0], last].map((p, i) => (
                <text key={p.date + i} x={x(p.date)} y={H - 8} textAnchor={i ? "end" : "start"} className="ui-equity__tick">
                  {formatShortDate(p.date)}
                </text>
              ))}
              <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {hp && (
                <g pointerEvents="none">
                  <line x1={x(hp.date)} x2={x(hp.date)} y1={PAD.top} y2={PAD.top + plotH} stroke="var(--line-strong)" strokeWidth="1" />
                  <circle cx={x(hp.date)} cy={y(hp.equity)} r="4" fill="var(--accent)" stroke="var(--canvas)" strokeWidth="2" />
                </g>
              )}
              <rect
                x={PAD.left}
                y={PAD.top}
                width={plotW}
                height={plotH}
                fill="transparent"
                onPointerMove={onMove}
                onPointerLeave={() => setHover(null)}
              />
            </svg>
            {hp && (
              <div
                className="ui-equity__tip"
                style={{ left: Math.min(Math.max(x(hp.date), 90), width - 90), top: y(hp.equity) - 92 >= 0 ? y(hp.equity) - 92 : y(hp.equity) + 16 }}
                role="presentation"
              >
                <p className="caption ww-muted">{formatDate(hp.date)}</p>
                <p className="figure-sm ww-num">{formatMoney(hp.equity, currency, true)}</p>
                {hp.trade !== null && (
                  <p className="caption ww-muted ww-num">
                    {hp.pair} {formatMoney(hp.trade, currency, true)}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {series.length > 1 && (
        <table className="ww-sr-only">
          <caption>Equity by date</caption>
          <thead>
            <tr>
              <th>Date</th>
              <th>Equity</th>
            </tr>
          </thead>
          <tbody>
            {series.map((p) => (
              <tr key={p.date}>
                <td>{formatDate(p.date)}</td>
                <td>{formatMoney(p.equity, currency, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
