"use client";

import { Check, Loader2 } from "lucide-react";
import type { Plan } from "@/lib/types";
import { PLAN_CONFIG } from "@/lib/plans";
import { Badge, Card, CardContent, CardFooter } from "./ui";

const PLANS = PLAN_CONFIG.map((p) => ({ ...p, featured: !!p.recommended }));

export function PlanCards({ onChoose, busy, current }: { onChoose: (plan: Plan) => void; busy?: Plan | null; current?: Plan | null }) {
  return (
    <div className="ui-plans">
      {PLANS.map((p) => (
        <Card key={p.plan} featured={p.featured}>
          <CardContent className="ui-stack" >
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 24 }}>
                <h3 className="ui-h2">{p.name}</h3>
                {p.featured && <Badge>Recommended</Badge>}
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
            {p.head && <p className="ui-muted" style={{ fontWeight: 600 }}>{p.head}</p>}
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
