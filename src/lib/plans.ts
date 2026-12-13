import { PLAN_LIMITS, type Plan } from "./types";

/** One source for plan names, prices, subtitles and features: landing, billing and the paywall all read this. */
export interface PlanConfig {
  plan: Plan;
  name: string;
  price: number;
  monthly: number;
  lead: string;
  head?: string;
  features: string[];
  recommended?: boolean;
}

// PRD: Ultra = 200 analyses and a deeper analysis mode with an optimized prompt (the extra depth itself is not built in the mock yet).
export const PLAN_CONFIG: PlanConfig[] = [
  {
    plan: "pro",
    name: PLAN_LIMITS.pro.label,
    price: PLAN_LIMITS.pro.price,
    monthly: PLAN_LIMITS.pro.monthly,
    lead: "For traders who analyze a few charts a day.",
    features: ["100 analyses per month", "Verdict, levels, zones and reasoning", "Journal with win rate, risk-reward and PnL", "Risk calculator for forex and futures"],
  },
  {
    plan: "ultra",
    name: PLAN_LIMITS.ultra.label,
    price: PLAN_LIMITS.ultra.price,
    monthly: PLAN_LIMITS.ultra.monthly,
    lead: "More analyses and a deeper read of every chart.",
    head: "Everything in Pro, plus:",
    features: ["200 analyses per month", "Deeper analysis with an optimized prompt"],
    recommended: true,
  },
];

export const perAnalysis = (plan: Plan) => (Math.round((PLAN_LIMITS[plan].price * 100) / PLAN_LIMITS[plan].monthly) / 100).toFixed(2);
