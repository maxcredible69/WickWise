"use client";

import { Check, Loader2 } from "lucide-react";
import type { Plan } from "@/lib/types";
import { Badge, Card, CardContent, CardFooter } from "./ui";

const PLANS: Array<{ plan: Plan; name: string; price: number; lead: string; features: string[]; featured: boolean }> = [
  {
    plan: "pro",
    name: "Pro",
    price: 29,
    lead: "For traders who analyze a few charts a day.",
    features: ["100 analyses per month", "Verdict, levels, zones and reasoning", "Journal with win rate, risk-reward and PnL", "Risk calculator for forex and futures"],
    featured: false,
  },
  {
    plan: "ultra",
    name: "Ultra",
    price: 49,
    lead: "More analyses and a deeper read of every chart.",
    features: ["200 analyses per month", "Deep analysis with an optimized prompt", "Journal with win rate, risk-reward and PnL", "Risk calculator for forex and futures"],
    featured: true,
  },
];

export function PlanCards({ onChoose, busy, current }: { onChoose: (plan: Plan) => void; busy?: Plan | null; current?: Plan | null }) {
  return (
    <div className="ui-plans">
      {PLANS.map((p) => (
        <Card key={p.plan} featured={p.featured}>
          <CardContent className="ui-stack" >
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 24 }}>
                <h3 className="ui-h2">{p.name}</h3>
                {p.featured && <Badge>Most popular</Badge>}
              </div>
              <p className="ui-muted" style={{ marginTop: 4 }}>
                {p.lead}
              </p>
              <p className="ui-plan__price" style={{ marginTop: 20 }}>
                <strong className="ui-num">${p.price}</strong>
                <span className="ui-muted">per month</span>
              </p>
            </div>
            <div className="ui-separator" />
            <ul className="ui-plan__list">
              {p.features.map((f) => (
                <li key={f}>
                  <Check />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <button
              type="button"
              className={`ui-btn ui-btn--lg ui-btn--block ${p.featured ? "" : "ui-btn--outline"}`}
              onClick={() => onChoose(p.plan)}
              disabled={!!busy || current === p.plan}
            >
              {busy === p.plan && <Loader2 className="ui-spin" />}
              {current === p.plan ? "Current plan" : busy === p.plan ? "Opening checkout" : `Choose ${p.name}`}
            </button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
