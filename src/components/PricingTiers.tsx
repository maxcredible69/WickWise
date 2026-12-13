import type { Plan } from "@/lib/types";
import { Icon } from "./Icon";

const TIERS: Array<{ plan: Plan; name: string; price: number; lead: string; features: string[]; featured: boolean }> = [
  {
    plan: "pro",
    name: "Pro",
    price: 29,
    lead: "For traders who analyze a few charts a day.",
    features: ["100 analyses per month", "Journal with win rate, risk-reward and PnL", "Risk calculator for forex and futures"],
    featured: false,
  },
  {
    plan: "ultra",
    name: "Ultra",
    price: 49,
    lead: "More analyses and a deeper read of every chart.",
    features: ["200 analyses per month", "Deeper analysis with an optimized prompt", "Journal with win rate, risk-reward and PnL", "Risk calculator for forex and futures"],
    featured: true,
  },
];

export function PricingTiers({
  onChoose,
  busy,
  current,
}: {
  onChoose: (plan: Plan) => void;
  busy?: Plan | null;
  current?: Plan | null;
}) {
  return (
    <div className="ww-tiers">
      {TIERS.map((t) => (
        <article key={t.plan} className={`ww-tier ${t.featured ? "ww-tier--featured" : ""}`}>
          <h3 className="title">{t.name}</h3>
          <p className="ww-tier__price">
            <span className="figure ww-num">${t.price}</span>
            <span className="body-sm ww-muted">per month</span>
          </p>
          <p className="ww-tier__lead body-sm">{t.lead}</p>
          <ul className="ww-tier__list body-sm">
            {t.features.map((f) => (
              <li key={f}>
                <Icon name="check" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <div className="ww-tier__cta">
            <button
              type="button"
              className={`ww-button ${t.featured ? "ww-button--primary" : "ww-button--secondary"} ww-button--block ww-button--lg label`}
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
