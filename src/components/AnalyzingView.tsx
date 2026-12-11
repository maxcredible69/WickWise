"use client";

import { useEffect, useState } from "react";

// Analysis loading state, direction "B: result builds up" (chosen by Mäx, 2026-12-11).
// The result's outline appears row by row as hairline placeholders. It shows nothing invented:
// no candle counts, no detected pair, no level lines on the chart.

export const ANALYSIS_STEPS = ["Reading the chart", "Finding structure and zones", "Setting levels", "Writing the reasons"];

const ROWS = ["Take profit 2", "Take profit 1", "Entry", "Stop loss", "Reasoning"];

const ease = (t: number) => 1 - Math.pow(1 - t, 1.5);

/** Outline of a result. `shown` rows are visible, the rest stay faint. Also used, fully shown, behind the paywall. */
export function ResultSkeleton({ shown, verdictShown }: { shown: number; verdictShown: boolean }) {
  return (
    <div className="ui-skel" aria-hidden="true">
      <p className={`ui-skel__verdict verdict ${verdictShown ? "is-on" : ""}`}>· · ·</p>
      <ul className="ui-skel__rows">
        {ROWS.map((r, i) => (
          <li key={r} className={i < shown ? "is-on" : ""}>
            <span className="body ww-muted">{r}</span>
            <span className="ui-skel__bar" style={{ width: r === "Reasoning" ? 160 : 72 }} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Progress eases towards 96% over `duration` and waits there until the caller swaps the view. */
export function AnalyzingView({ image, duration }: { image: string; duration: number }) {
  const [t, setT] = useState(0);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      // rAF timestamps can be slightly earlier than `start`, so clamp at 0.
      const p = Math.min(1, Math.max(0, (now - start) / duration));
      setT(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration]);

  const pct = Math.round(ease(t) * 96);
  const step = Math.max(0, Math.min(ANALYSIS_STEPS.length - 1, Math.floor((pct / 96) * ANALYSIS_STEPS.length)));
  // Rows follow the visible percentage, like the step text.
  const shown = Math.min(ROWS.length, Math.floor((pct / 96) * (ROWS.length + 0.5)));

  return (
    <div className="ui-build">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ui-build__chart" src={image} alt="Chart being analyzed" />
      <div className="ui-build__main">
        <ResultSkeleton shown={shown} verdictShown={pct > 8} />
        <div className="ui-build__status" aria-live="polite">
          <p className="title">{ANALYSIS_STEPS[step]}</p>
          <p className="ui-build__pct">{pct}%</p>
        </div>
        <div
          className="ui-build__bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Analysis progress"
        >
          <span style={{ width: `${pct}%` }} />
        </div>
        <p className="caption ww-muted">Not financial advice.</p>
      </div>
    </div>
  );
}
