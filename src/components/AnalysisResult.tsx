"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Analysis } from "@/lib/types";
import { formatDate, formatPrice, formatRR, formatTime, riskReward } from "@/lib/format";
import { useStore } from "@/lib/store";
import { useToast } from "@/components/Toast";
import "../styles/analyze.css";

// Reveal timeline in ms after the answer arrives (about 2 s). Each element gets its time as a CSS variable
// (--d, used as transition-delay), so the browser runs the stagger and React does not re-render per tick.
// The reading overlay fades out (readOut..readOut+READ_FADE) while the verdict is already coming in (crossfade).
const T = { tags: 0, zones: 170, levels: [330, 430, 530, 630], reasons: [730, 830, 930, 1030, 1130], warn: 1170, readOut: 1100, verdict: 1270, countMs: 600, buttons: 1500, end: 2000 };
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const STATUS = ["Reading your chart", "Finding key zones", "Mapping the structure", "Weighing the setup", "Setting levels", "Writing the reasons"];

type Stage = "hidden" | "go" | "done" | "instant";

const PENDING: Analysis = {
  id: "pending", createdAt: new Date().toISOString(), imageUrl: null, context: "", pair: "", timeframe: "", verdict: "none", confidence: 0,
  entry: null, stopLoss: null, takeProfit: null, breakEven: null, zones: [], reasons: [], invalidation: "", mode: "standard", journalEntryId: null,
};

function Skel({ n, w = "100%" }: { n: number; w?: string }) {
  return (
    <ul className="wz-skel" aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => (
        <li key={i}>
          <span style={{ width: i % 2 ? "48%" : w === "100%" ? "62%" : w }} />
        </li>
      ))}
    </ul>
  );
}

const ICON = {
  up: "M12 19V5M5 12l7-7 7 7",
  down: "M12 5v14M19 12l-7 7-7-7",
  minus: "M6 12h12",
};
const KIND: Record<string, string> = { support: "Support", resistance: "Resistance", other: "Reference" };
const COLOR: Record<string, string> = { tp: "var(--buy)", be: "var(--wd-subtle)", entry: "var(--wd-blue)", sl: "var(--sell)" };

/** "Invalid if a candle closes..." becomes "A candle closes...": the title already says it. */
function stripInvalidIf(text: string): string {
  const t = text.replace(/^invalid if[:,]?\s*/i, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}


function Chart({ a }: { a: Analysis }) {
  return (
    <div className="wz-chart">
      <div className="wz-chart__frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a.imageUrl!} alt={`Uploaded chart for ${a.pair}`} />
      </div>
    </div>
  );
}

/**
 * Result layout. With `analysis` null it shows calm placeholders for `imageUrl`. With `reveal` the content then
 * appears step by step (tags, zones, levels, reasons, verdict with the confidence counting up). Without `reveal`
 * (or with prefers-reduced-motion) everything is shown at once.
 */
export function AnalysisResult({ analysis, imageUrl, reveal = false, onRevealed }: { analysis: Analysis | null; imageUrl?: string | null; reveal?: boolean; onRevealed?: () => void }) {
  const store = useStore();
  const router = useRouter();
  const toast = useToast();
  const pending = analysis === null;
  const [msg, setMsg] = useState(0);
  useEffect(() => {
    if (!pending) return;
    const id = window.setInterval(() => setMsg((m) => Math.min(m + 1, STATUS.length - 1)), 1700);
    return () => window.clearInterval(id);
  }, [pending]);
  const a = analysis ?? { ...PENDING, imageUrl: imageUrl ?? null };

  // Stage of the reveal. Decided before the first paint: no frame ever shows the finished result by accident.
  //  hidden = elements rendered in their start state, instant = no animation (saved analysis, reduced motion),
  //  go = CSS transitions run (delays from --d), done = reveal finished.
  const [stage, setStage] = useState<Stage>(reveal ? "hidden" : "instant");
  const rootRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);
  const confNumRef = useRef<HTMLElement>(null);
  const confLabelRef = useRef<HTMLSpanElement>(null);
  const confBarRef = useRef<HTMLSpanElement>(null);

  function finish() {
    if (doneRef.current) return;
    doneRef.current = true;
    onRevealed?.();
  }

  useLayoutEffect(() => {
    if (pending || stage !== "hidden") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStage("instant");
      finish();
      return;
    }
    void rootRef.current?.offsetHeight; // commit the start state to the style engine, then switch: transitions run
    setStage("go");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, stage]);

  // While "go": one timer for the end, one requestAnimationFrame loop for the count-up. No React state per tick.
  useEffect(() => {
    if (stage !== "go" || !analysis) return;
    const target = analysis.confidence;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0 - T.verdict) / T.countMs));
      if (p > 0) {
        const e = 1 - Math.pow(1 - p, 3);
        if (confNumRef.current) confNumRef.current.textContent = `${Math.round(target * e)}%`;
        if (confLabelRef.current) confLabelRef.current.textContent = `${Math.round(target * e)}% confidence`;
        confBarRef.current?.style.setProperty("--p", String((target / 100) * e));
      }
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const end = window.setTimeout(() => {
      setStage("done");
      finish();
    }, T.end);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(end);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const settled = stage === "done" || stage === "instant";
  const visible = !pending && stage !== "hidden";
  const done = !pending && settled;
  const confText = settled ? `${a.confidence}%` : "0%";
  const hasLevels = a.verdict !== "none" && a.entry !== null && a.stopLoss !== null;
  const word = a.verdict === "buy" ? "BUY" : a.verdict === "sell" ? "SELL" : "NO TRADE";
  const icon = a.verdict === "buy" ? ICON.up : a.verdict === "sell" ? ICON.down : ICON.minus;

  const levels = [
    { kind: "tp", name: "Take profit", short: "TP", key: "takeProfit" as const, value: a.takeProfit },
    { kind: "be", name: "Break even", short: "BE", key: "breakEven" as const, value: a.breakEven },
    { kind: "entry", name: "Entry", short: "Entry", key: "entry" as const, value: a.entry },
    { kind: "sl", name: "Stop loss", short: "SL", key: "stopLoss" as const, value: a.stopLoss },
  ]
    .filter((r): r is typeof r & { value: number } => r.value !== null)
    .sort((x, y) => y.value - x.value);

  function addToJournal() {
    if (a.journalEntryId) return router.push(`/journal/${a.journalEntryId}`);
    const entry = store.journalFromAnalysis(a.id);
    if (entry) {
      toast("Added to your journal");
      router.push("/journal");
    }
  }

  return (
    <div ref={rootRef} className={`wz-page2 ${visible ? "is-go" : ""} ${stage === "instant" ? "is-instant" : ""}`}>
      <p className="wz-sr" role="status">
        {pending ? "Analyzing your chart." : settled ? `Analysis ready: ${word}${a.verdict === "none" ? "" : `, ${a.confidence}% confidence`}.` : ""}
      </p>
      <header className="wz-top">
        <div className="wz-top__tags">
          {pending ? (
            <>
              <span className="wz-tag wz-tag--lg wz-ph" style={{ width: 86 }} />
              <span className="wz-tag wz-tag--lg wz-ph" style={{ width: 52 }} />
              <span className="wz-tag wz-tag--lg wz-ph" style={{ width: 150 }} />
            </>
          ) : (
            <div className="wz-rv wz-tags" style={d(T.tags)}>
              <span className="wz-tag wz-tag--lg wz-tag--strong">{a.pair}</span>
              <span className="wz-tag wz-tag--lg">{a.timeframe}</span>
              <span className="wz-tag wz-tag--lg">
                {formatDate(a.createdAt)}, {formatTime(a.createdAt)}
              </span>
              {a.mode === "deep" && <span className="wz-tag wz-tag--lg">Deep analysis</span>}
            </div>
          )}
        </div>
        <div className="wz-top__buttons wz-fade" style={d(T.buttons)}>
          <Link className="wz-btn wz-btn--ghost" href="/analyze">
            New analysis
          </Link>
          {hasLevels && (
            <Link className="wz-btn wz-btn--secondary" href={`/calculator?analysis=${a.id}`}>
              Size this trade
            </Link>
          )}
          {hasLevels && (
            <button type="button" className="wz-btn wz-btn--primary" onClick={addToJournal}>
              {a.journalEntryId ? "Open journal entry" : "Add to journal"}
            </button>
          )}
        </div>
      </header>

      <div className="wz-main2">
        <aside className="wd-panel wz-side" aria-label="Result" aria-busy={pending}>
          <div className="wz-vwrap">
            {!pending && (
              <div className={`wz-verdict__field wz-verdict--${a.verdict} ${a.verdict === "none" ? "is-long" : ""} wz-vfield`} style={d(T.verdict)}>
                <h1 id="verdict-title" className="wz-verdict__word">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={icon} />
                  </svg>
                  {word}
                </h1>
                <span className="wz-fieldconf" aria-hidden="true">
                  <b ref={confNumRef}>{confText}</b>
                  <small>confidence</small>
                </span>
              </div>
            )}
            {(pending || reveal) && (
              <div className={`wz-verdict__field wz-verdict--none wz-reading ${pending ? "" : "wz-reading--over"}`} style={d(T.readOut)} aria-hidden="true">
                <span>{pending ? STATUS[msg] : STATUS[STATUS.length - 1]}</span>
                <span className="wz-dots">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            )}
          </div>
          <div className="wz-conf wz-rv" style={d(T.verdict)}>
            <span ref={confLabelRef}>{settled && !pending ? `${a.confidence}% confidence` : "Confidence"}</span>
            <div className="wz-conf__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={settled && !pending ? a.confidence : 0} aria-label="Confidence">
              <span ref={confBarRef} style={{ "--p": settled && !pending ? a.confidence / 100 : 0 } as CSSProperties} />
            </div>
          </div>
          <p className="wz-disclaimer">Not financial advice.</p>

          <div className="wz-side__levels">
            <h2 id="levels-title">Levels</h2>
            {pending ? (
              <Skel n={4} />
            ) : hasLevels ? (
              <>
                <ul className="wz-rows">
                  {levels.map((l, i) => (
                    <li key={l.name} className="wz-sk" style={d(T.levels[Math.min(i, 3)])}>
                      <span className="wz-dot" style={{ background: COLOR[l.kind] }} aria-hidden="true" />
                      <span className="wz-name">{l.name}</span>
                      <span className="wz-val">{formatPrice(a.pair, l.value)}</span>
                    </li>
                  ))}
                </ul>
                <p className="wz-sub wz-rv" style={d(T.levels[3])}>Risk-reward {formatRR(riskReward(a.entry, a.stopLoss, a.takeProfit))}</p>
                {a.breakEven !== null && (
                  <p className="wz-sub wz-rv" style={d(T.levels[3])}>
                    Move your stop to the entry once price reaches the break even level.
                  </p>
                )}
              </>
            ) : (
              <p className="wz-sub wz-rv" style={d(T.levels[0])}>No clean setup on this chart. Wait for structure to form, then analyze again.</p>
            )}
          </div>
        </aside>

        <section className="wd-panel wz-chartpanel" aria-label="Chart">
          {a.context && !pending && (
            <p className="wz-ctx wz-rv" style={d(T.tags)}>
              <span className="wz-tag wz-tag--lg">Context: {a.context}</span>
            </p>
          )}
          {a.imageUrl ? (
            <Chart a={a} />
          ) : (
            <div className="wz-empty">Image not stored for this demo analysis.</div>
          )}
        </section>
      </div>

      <div className="wz-lower">
        <section className="wd-panel" aria-labelledby="reasoning-title">
          <h2 id="reasoning-title">Reasoning</h2>
          {pending ? (
            <Skel n={4} />
          ) : (
            <ul className="wz-reasons">
              {a.reasons.map((r, i) => (
                <li key={r} className="wz-sk" style={d(T.reasons[Math.min(i, T.reasons.length - 1)])}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="wd-panel" aria-labelledby="zones-title">
          <h2 id="zones-title">Key zones</h2>
          {pending ? (
            <Skel n={3} />
          ) : (
            <ul className="wz-rows">
              {a.zones.map((z) => (
                <li key={z.label} className="wz-sk" style={d(T.zones)}>
                  <span className="wz-name">{z.label}</span>
                  <span className="wz-tag">{KIND[z.kind]}</span>
                  <span className="wz-range">{z.from === z.to ? formatPrice(a.pair, z.from) : `${formatPrice(a.pair, z.from)} – ${formatPrice(a.pair, z.to)}`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="wz-warn wz-sk" style={d(T.warn)} role={pending ? undefined : "note"} aria-hidden={pending || undefined}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 9v4M12 17h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        </svg>
        <p>
          {pending ? "\u00a0" : (
            <>
              <b>Invalid if</b> {stripInvalidIf(a.invalidation)}
            </>
          )}
        </p>
      </div>
    </div>
  );
}
