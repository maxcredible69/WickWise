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

// What Ultra really adds is a "Deep analysis" mode; the extra depth itself is not built in the mock yet.
export const PLAN_CONFIG: PlanConfig[] = [
  {
    plan: "standard",
    name: PLAN_LIMITS.standard.label,
    price: PLAN_LIMITS.standard.price,
    monthly: PLAN_LIMITS.standard.monthly,
    lead: "To get started, or for the occasional chart.",
    features: ["15 analyses per month", "Verdict, levels, zones and reasoning", "Journal with win rate, risk-reward and PnL", "Risk calculator for forex and futures"],
  },
  {
    plan: "pro",
    name: PLAN_LIMITS.pro.label,
    price: PLAN_LIMITS.pro.price,
    monthly: PLAN_LIMITS.pro.monthly,
    lead: "For traders who analyze a few charts a day.",
    features: ["100 analyses per month", "Verdict, levels, zones and reasoning", "Journal with win rate, risk-reward and PnL", "Risk calculator for forex and futures"],
    recommended: true,
  },
  {
    plan: "ultra",
    name: PLAN_LIMITS.ultra.label,
    price: PLAN_LIMITS.ultra.price,
    monthly: PLAN_LIMITS.ultra.monthly,
    lead: "More analyses and a more detailed read of every chart.",
    head: "Everything in Pro, plus:",
    features: ["200 analyses per month", "More detailed reasoning and key zones"],
  },
];

export const perAnalysis = (plan: Plan) => (Math.round((PLAN_LIMITS[plan].price * 100) / PLAN_LIMITS[plan].monthly) / 100).toFixed(2);
