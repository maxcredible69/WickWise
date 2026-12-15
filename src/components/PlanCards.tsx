"use client";

import type { Plan } from "@/lib/types";
import { PLAN_CONFIG, perAnalysis } from "@/lib/plans";
import { PLAN_LIMITS } from "@/lib/types";
import "../styles/billing.css";

const CHECK = "M5 12.5l4.5 4.5L19 7.5";

/** The three plans as on the billing page (same markup and styles), for the paywall on /analyze. */
export function PlanCards({ onChoose, busy, current }: { onChoose: (plan: Plan) => void; busy?: Plan | null; current?: Plan | null }) {
  return (
    <div className="wb-plans">
      {PLAN_CONFIG.map((p) => {
        const isBusy = busy === p.plan;
        return (
          <section key={p.plan} className={`wd-panel wb-plan ${p.recommended ? "is-rec" : ""}`} aria-labelledby={`pc-${p.plan}-name`}>
            <div className="wb-plan__top">
              <h2 id={`pc-${p.plan}-name`}>{PLAN_LIMITS[p.plan].label}</h2>
              {p.recommended && <span className="wb-pill wb-pill--rec">Recommended</span>}
            </div>
            <p className="wb-plan__lead">{p.lead}</p>
            <p className="wb-price">
              <strong className="ww-num">${PLAN_LIMITS[p.plan].price}</strong> <span>per month</span>
            </p>
            {p.recommended && <p className="wb-per">${perAnalysis(p.plan)} per analysis</p>}
            <hr />
            {p.head && <p className="wb-head">{p.head}</p>}
            <ul className="wb-list">
              {p.features.map((f) => (
                <li key={f}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={CHECK} />
                  </svg>
                  {f}
                </li>
              ))}
            </ul>
            <div className="wb-plan__cta">
              <button type="button" className={`wb-btn ${p.recommended ? "wb-btn--primary" : "wb-btn--secondary"}`} onClick={() => onChoose(p.plan)} disabled={!!busy || current === p.plan} aria-busy={isBusy}>
                {isBusy && <span className="wb-spin" aria-hidden="true" />}
                {current === p.plan ? "Current plan" : isBusy ? "Opening checkout" : `Choose ${PLAN_LIMITS[p.plan].label}`}
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
