"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { formatPrice, formatRR, formatTime, riskReward } from "@/lib/format";
import type { Analysis, Verdict } from "@/lib/types";
import "../../../styles/history.css";

const PAGE = 25;
const DAY = 86_400_000;
const RANGES = [
  { id: "all", label: "All time", days: 0 },
  { id: "7", label: "Last 7 days", days: 7 },
  { id: "30", label: "Last 30 days", days: 30 },
] as const;

const PATH = { up: "M12 19V5M5 12l7-7 7 7", down: "M12 5v14M19 12l-7 7-7-7", minus: "M6 12h12", check: "M5 12.5l4.5 4.5L19 7.5", chevron: "M9 5l7 7-7 7" };

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function VerdictBadge({ verdict }: { verdict: Verdict }) {
  const kind = verdict === "buy" ? { cls: "buy", icon: PATH.up, word: "Buy" } : verdict === "sell" ? { cls: "sell", icon: PATH.down, word: "Sell" } : { cls: "none", icon: PATH.minus, word: "No trade" };
  return (
    <span className={`wh-badge wh-badge--${kind.cls}`}>
      <Icon d={kind.icon} />
      {kind.word}
    </span>
  );
}

function Thumb({ a }: { a: Analysis }) {
  if (a.imageUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="wh-thumb" src={a.imageUrl} alt="" />;
  return (
    <span className="wh-thumb wh-thumb--empty" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M5 16V9M5 7V5M12 19v-5M12 12V6M19 15v-4M19 9V5" />
        <rect x="3.5" y="9" width="3" height="7" rx="0.6" />
        <rect x="10.5" y="12" width="3" height="2" rx="0.6" />
        <rect x="17.5" y="11" width="3" height="4" rx="0.6" />
      </svg>
    </span>
  );
}

function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  if (dayKey(iso) === dayKey(now.toISOString())) return "Today";
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  if (dayKey(iso) === dayKey(y.toISOString())) return "Yesterday";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
}

export default function HistoryPage() {
  const store = useStore();
  const [query, setQuery] = useState("");
  const [verdict, setVerdict] = useState<"" | Verdict>("");
  const [tf, setTf] = useState("");
  const [range, setRange] = useState<(typeof RANGES)[number]["id"]>("all");
  const [shown, setShown] = useState(PAGE);

  const timeframes = useMemo(() => Array.from(new Set(store.analyses.map((a) => a.timeframe))), [store.analyses]);
  const filtered = useMemo(() => {
    const days = RANGES.find((r) => r.id === range)?.days ?? 0;
    const from = days ? Date.now() - days * DAY : 0;
    return [...store.analyses]
      .filter((a) => (!query || a.pair.toLowerCase().includes(query.trim().toLowerCase())) && (!verdict || a.verdict === verdict) && (!tf || a.timeframe === tf) && new Date(a.createdAt).getTime() >= from)
      .sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime());
  }, [store.analyses, query, verdict, tf, range]);

  const rows = filtered.slice(0, shown);
  const groups = useMemo(() => {
    const out: Array<{ key: string; label: string; items: Analysis[] }> = [];
    for (const a of rows) {
      const k = dayKey(a.createdAt);
      const last = out[out.length - 1];
      if (last && last.key === k) last.items.push(a);
      else out.push({ key: k, label: dayLabel(a.createdAt), items: [a] });
    }
    return out;
  }, [rows]);

  const active = !!(query || verdict || tf || range !== "all");
  const none = store.analyses.length === 0;
  function change<T>(set: (v: T) => void) {
    return (v: T) => {
      set(v);
      setShown(PAGE);
    };
  }
  function reset() {
    setQuery("");
    setVerdict("");
    setTf("");
    setRange("all");
    setShown(PAGE);
  }

  return (
    <div className="wh">
      <header className="wd-head">
        <div>
          <h1>History</h1>
          <p>Every chart you analyzed. Open one to see the full result.</p>
        </div>
        <Link href="/analyze" className="wd-btn">
          Analyze chart
        </Link>
      </header>

      <section className="wd-panel wh-panel" aria-label="Analyses">
        {none ? (
          <div className="wh-empty">
            <p>No analyses yet.</p>
            <Link href="/analyze" className="wd-btn">
              Analyze a chart
            </Link>
          </div>
        ) : (
          <>
            <div className="wh-filters">
              <input type="search" aria-label="Search pair" placeholder="Search pair" value={query} onChange={(e) => change(setQuery)(e.target.value)} />
              <select aria-label="Verdict" value={verdict} onChange={(e) => change(setVerdict)(e.target.value as Verdict | "")}>
                <option value="">All verdicts</option>
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
                <option value="none">No trade</option>
              </select>
              <select aria-label="Timeframe" value={tf} onChange={(e) => change(setTf)(e.target.value)}>
                <option value="">All timeframes</option>
                {timeframes.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              <select aria-label="Date range" value={range} onChange={(e) => change(setRange)(e.target.value as typeof range)}>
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
                {filtered.length} {filtered.length === 1 ? "analysis" : "analyses"}
              </span>
            </div>

            {filtered.length === 0 ? (
              <div className="wh-empty">
                <p>No analyses match these filters.</p>
                <button type="button" className="wh-more" onClick={reset}>
                  Reset filters
                </button>
              </div>
            ) : (
              <>
                <div className="wh-scroll">
                <div className="wh-inner">
                <div className="wh-cols" aria-hidden="true">
                  <span>Analysis</span>
                  <span>Verdict</span>
                  <span className="wh-r">Confidence</span>
                  <span className="wh-r">Entry</span>
                  <span className="wh-r">Stop</span>
                  <span className="wh-r">Risk-reward</span>
                  <span>Journal</span>
                  <span />
                </div>
                {groups.map((g) => (
                  <div key={g.key} className="wh-group">
                    <h2>{g.label}</h2>
                    <ul>
                      {g.items.map((a) => (
                        <li key={a.id}>
                          <Link href={`/analyze/${a.id}`} className="wh-row">
                            <span className="wh-c1">
                              <Thumb a={a} />
                              <span className="wh-pair">
                                <b>{a.pair}</b>
                                <span>
                                  {a.timeframe} · {formatTime(a.createdAt)}
                                </span>
                              </span>
                            </span>
                            <span className="wh-c2">
                              <VerdictBadge verdict={a.verdict} />
                            </span>
                            <span className="wh-stats">
                            <span className="wh-r wh-conf" data-label="Confidence">
                              {a.confidence}%
                            </span>
                            <span className="wh-r" data-label="Entry">
                              {formatPrice(a.pair, a.entry)}
                            </span>
                            <span className="wh-r" data-label="Stop">
                              {formatPrice(a.pair, a.stopLoss)}
                            </span>
                            <span className="wh-r" data-label="Risk-reward">
                              {formatRR(riskReward(a.entry, a.stopLoss, a.tp2 ?? a.tp1))}
                            </span>
                            </span>
                            <span className="wh-j">
                              {a.journalEntryId && (
                                <span className="wh-badge wh-badge--journal">
                                  <Icon d={PATH.check} />
                                  In journal
                                </span>
                              )}
                            </span>
                            <span className="wh-chev" aria-hidden="true">
                              <Icon d={PATH.chevron} />
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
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
          </>
        )}
      </section>
    </div>
  );
}
