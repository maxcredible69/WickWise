import "server-only";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Plan } from "@/lib/types";

/** Stripe client (server only). The key lives in STRIPE_SECRET_KEY. */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  return key ? new Stripe(key) : null;
}

const PRICE_ENV: Record<Plan, string | undefined> = {
  standard: process.env.STRIPE_PRICE_STANDARD,
  pro: process.env.STRIPE_PRICE_PRO,
  ultra: process.env.STRIPE_PRICE_ULTRA,
};

export const priceFor = (plan: Plan) => PRICE_ENV[plan];

export function planForPrice(priceId: string | undefined): Plan | null {
  if (!priceId) return null;
  if (priceId === PRICE_ENV.standard) return "standard";
  if (priceId === PRICE_ENV.pro) return "pro";
  if (priceId === PRICE_ENV.ultra) return "ultra";
  return null;
}

const iso = (unix: number) => new Date(unix * 1000).toISOString();

type Status = "active" | "past_due" | "canceled" | "none";

function mapStatus(s: Stripe.Subscription.Status): Status {
  if (s === "active" || s === "trialing") return "active";
  if (s === "past_due" || s === "unpaid") return "past_due";
  if (s === "canceled" || s === "incomplete_expired") return "canceled";
  return "none"; // incomplete, paused
}

/**
 * Writes the state of a Stripe subscription into `subscriptions`. The webhook is the only writer of
 * plan and status; the browser never decides what a user has paid for.
 */
export async function syncSubscription(stripe: Stripe, sub: Stripe.Subscription, userIdHint?: string | null) {
  const admin = createAdminClient();
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  let userId = userIdHint ?? sub.metadata?.user_id ?? null;
  if (!userId) {
    const { data } = await admin.from("subscriptions").select("user_id").eq("stripe_customer_id", customerId).maybeSingle();
    userId = data?.user_id ?? null;
  }
  if (!userId) return;

  const item = sub.items.data[0];
  const plan = planForPrice(item?.price.id);
  if (!item || !plan) return; // a price we do not sell: ignore

  // A scheduled downgrade shows up as a second phase on the subscription's schedule.
  let pending: Plan | null = null;
  const scheduleId = typeof sub.schedule === "string" ? sub.schedule : sub.schedule?.id;
  if (scheduleId && sub.status !== "canceled") {
    const schedule = await stripe.subscriptionSchedules.retrieve(scheduleId);
    const next = schedule.phases?.[1]?.items?.[0]?.price;
    const nextId = typeof next === "string" ? next : next?.id;
    const nextPlan = planForPrice(nextId);
    if (nextPlan && nextPlan !== plan) pending = nextPlan;
  }

  await admin
    .from("subscriptions")
    .update({
      plan,
      status: mapStatus(sub.status),
      stripe_customer_id: customerId,
      stripe_subscription_id: sub.id,
      period_start: iso(item.current_period_start),
      period_end: iso(item.current_period_end),
      pending_plan: pending,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);
}
