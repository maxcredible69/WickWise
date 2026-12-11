"use client";

import { useEffect, useState } from "react";
import "../styles/analyze.css";

// Analysis loading state: three steps with a status, no invented numbers and nothing read from the chart.

export const ANALYSIS_STEPS = ["Reading chart", "Finding zones", "Building levels"];

function Check() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

/** Steps advance on a timer over `duration`. The last step keeps spinning until the caller swaps the view. */
export function AnalyzingView({ image, duration }: { image: string; duration: number }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timers = ANALYSIS_STEPS.slice(1).map((_, i) => window.setTimeout(() => setStep(i + 1), ((i + 1) * duration) / ANALYSIS_STEPS.length));
    return () => timers.forEach(clearTimeout);
  }, [duration]);

  return (
    <section className="wd-panel wz-run" aria-label="Analysis in progress">
      <div>
        <ol className="wz-steps" aria-live="polite">
          {ANALYSIS_STEPS.map((label, i) => {
            const state = i < step ? "is-done" : i === step ? "is-active" : "is-todo";
            return (
              <li key={label} className={state}>
                <span className="wz-steps__mark" aria-hidden="true">
                  {state === "is-done" ? <Check /> : state === "is-active" ? <span className="wz-spin" /> : null}
                </span>
                {label}
                <span className="wd-sr" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
                  {state === "is-done" ? " done" : state === "is-active" ? " in progress" : " waiting"}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="wz-note" style={{ marginTop: 16 }}>
          Not financial advice.
        </p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="Chart being analyzed" />
    </section>
  );
}
