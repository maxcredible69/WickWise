import Link from "next/link";
import { PLAN_CONFIG, perAnalysis } from "@/lib/plans";

const Check = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/** Features every plan has are said once; each card lists only what differs. */
const COMMON = PLAN_CONFIG[0].features.filter((f) => PLAN_CONFIG.every((p) => p.features.includes(f)));

export function Pricing() {
  return (
    <section id="pricing" className="wl-sec wl-wrap" aria-labelledby="pricing-h">
      <div className="wl-head" data-rv>
        <h2 id="pricing-h">Pick your pace.</h2>
        <p>Three plans, billed monthly. Cancel any time in the billing portal.</p>
        <p className="wl-common">Every plan includes: {COMMON.map((f) => f.toLowerCase().replace(/^verdict, /, "verdict, ")).join(" · ")}.</p>
      </div>
      <div className="wl-tiers">
        {PLAN_CONFIG.map((t, i) => {
          const own = t.features.filter((f) => !COMMON.includes(f));
          return (
            <article key={t.plan} className={`wl-glass wl-tier ${t.recommended ? "is-rec" : ""}`} data-rv style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
              <div className="wl-tier__head">
                <h3>{t.name}</h3>
                {t.recommended && <span className="wl-tag">Recommended</span>}
              </div>
              <p className="wl-tier__price">
                <b className="wl-num">${t.price}</b> <span>per month</span>
              </p>
              <p className="wl-tier__per">
                <span className="wl-num">${perAnalysis(t.plan)}</span> per analysis
              </p>
              <p className="wl-tier__lead">{t.lead}</p>
              <ul>
                {own.map((f) => (
                  <li key={f}>
                    <Check />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href={`/signup?plan=${t.plan}`} className={`wl-pill wl-pill--block ${t.recommended ? "" : "wl-pill--ghost"}`}>
                Choose {t.name}
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
