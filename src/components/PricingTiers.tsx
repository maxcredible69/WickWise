import { PLAN_CONFIG, perAnalysis } from "@/lib/plans";
import type { Plan } from "@/lib/types";
import { Icon } from "./Icon";

/** Pricing tiers (the one card in the product). Names, prices and features come from the shared plan config. */
export function PricingTiers({ onChoose, busy, current }: { onChoose: (plan: Plan) => void; busy?: Plan | null; current?: Plan | null }) {
  return (
    <div className="ww-tiers">
      {PLAN_CONFIG.map((t) => (
        <article key={t.plan} className={`ww-tier ${t.recommended ? "ww-tier--featured" : ""}`}>
          <h3 className="title">
            {t.name}
            {t.recommended && <span className="caption ww-muted ww-tier__rec"> Recommended</span>}
          </h3>
          <p className="ww-tier__price">
            <span className="figure ww-num">${t.price}</span>
            <span className="body-sm ww-muted">per month</span>
          </p>
          <p className="ww-tier__lead body-sm">{t.lead}</p>
          {t.head && <p className="body-sm">{t.head}</p>}
          <ul className="ww-tier__list body-sm">
            {t.features.map((f) => (
              <li key={f}>
                <Icon name="check" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <p className="caption ww-muted">About ${perAnalysis(t.plan)} per analysis at full use.</p>
          <div className="ww-tier__cta">
            <button
              type="button"
              className={`ww-button ${t.recommended ? "ww-button--primary" : "ww-button--secondary"} ww-button--block ww-button--lg label`}
              onClick={() => onChoose(t.plan)}
              disabled={!!busy || current === t.plan}
            >
              {current === t.plan ? "Current plan" : busy === t.plan ? "Opening checkout…" : `Choose ${t.name}`}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
