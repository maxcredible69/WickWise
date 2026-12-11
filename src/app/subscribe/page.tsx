"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PublicShell } from "@/components/PublicShell";
import { PricingTiers } from "@/components/PricingTiers";
import { useStore } from "@/lib/store";
import type { Plan } from "@/lib/types";

export default function SubscribePage() {
  const store = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState<Plan | null>(null);

  async function choose(plan: Plan) {
    setBusy(plan);
    await store.choosePlan(plan); // Stripe Checkout in the real app
    router.push("/dashboard");
  }

  return (
    <PublicShell minimal>
      <div style={{ padding: "var(--space-8) 0" }}>
        <h1 className="headline">Choose your plan</h1>
        <p className="subtitle ww-muted" style={{ margin: "var(--space-3) 0 var(--space-6)" }}>
          Billed monthly through Stripe. Change or cancel in the billing portal.
        </p>
        <PricingTiers onChoose={choose} busy={busy} current={store.subscription?.status === "active" ? store.subscription.plan : null} />
        <p className="caption ww-subtle" style={{ marginTop: "var(--space-5)" }}>
          Demo mode: no payment is taken. Choosing a plan activates it right away.
        </p>
      </div>
    </PublicShell>
  );
}
