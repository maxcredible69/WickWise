import "server-only";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Plan } from "@/lib/types";

/**
 * API version the code is written against (item.current_period_*, invoice.parent). Pinned so an SDK update cannot change
 * the shape silently; create the webhook endpoint in the Stripe dashboard with the same version.
 */
export const STRIPE_API_VERSION = "2026-11-18.endive";

/** Stripe client (server only). The key lives in STRIPE_SECRET_KEY. */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  return key ? new Stripe(key, { apiVersion: STRIPE_API_VERSION }) : null;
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
 *
 * Stripe does not deliver events in order, so the subscription is always re-read from Stripe (never trusted from the
 * event payload), and a late event about an older subscription never overwrites a newer active one.
 */
export async function syncSubscription(stripe: Stripe, subOrId: Stripe.Subscription | string, userIdHint?: string | null) {
  const admin = createAdminClient();
  let sub: Stripe.Subscription;
  try {
    sub = await stripe.subscriptions.retrieve(typeof subOrId === "string" ? subOrId : subOrId.id);
  } catch (e) {
    if ((e as { code?: string }).code === "resource_missing") return; // e.g. the customer was deleted with the account
    throw e;
  }
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  let userId = userIdHint ?? sub.metadata?.user_id ?? null;
  if (!userId) {
    const { data } = await admin.from("subscriptions").select("user_id").eq("stripe_customer_id", customerId).maybeSingle();
    userId = data?.user_id ?? null;
  }
  if (!userId) return;

  const { data: current } = await admin.from("subscriptions").select("status,stripe_subscription_id").eq("user_id", userId).maybeSingle();
  if (current?.stripe_subscription_id && current.stripe_subscription_id !== sub.id) {
    if (current.status === "active" || current.status === "past_due") {
      // The user already has another live subscription. A second active one is a duplicate checkout (two tabs):
      // cancel it at once so nobody pays twice. Anything else about an old subscription is stale: ignore it.
      if (sub.status === "active" || sub.status === "trialing") {
        await stripe.subscriptions.cancel(sub.id, { invoice_now: false, prorate: false });
        console.error("duplicate subscription canceled", sub.id);
      }
      return;
    }
  }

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
