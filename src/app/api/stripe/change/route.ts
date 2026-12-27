import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { userGuard } from "@/lib/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe, priceFor, syncSubscription } from "@/lib/stripe";
import { PLAN_LIMITS, type Plan } from "@/lib/types";

/**
 * Plan change for an active subscriber.
 * Upgrade: immediately. The new plan's full price is invoiced and charged now, with no credit for the unused time of the old plan
 * (proration_behavior: none), and a new billing period starts today (billing_cycle_anchor: now). With `preview: true` it only returns the amount due.
 * Downgrade: scheduled for the end of the paid period (a subscription schedule with a second phase).
 * Choosing the current plan again cancels a scheduled downgrade.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const refused = await userGuard(request, user.id, "change", 20);
  if (refused) return refused;

  const stripe = getStripe();
  const body = (await request.json().catch(() => ({}))) as { plan?: Plan; preview?: boolean };
  const target = body.plan;
  if (!stripe || !target || !(target in PLAN_LIMITS) || !priceFor(target)) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const admin = createAdminClient();
  const { data: row } = await admin.from("subscriptions").select("plan,status,stripe_subscription_id").eq("user_id", user.id).single();
  if (!row?.stripe_subscription_id || row.status !== "active" || !row.plan) return NextResponse.json({ error: "no_subscription" }, { status: 409 });

  const current = row.plan as Plan;
  const sub = await stripe.subscriptions.retrieve(row.stripe_subscription_id);
  const item = sub.items.data[0];
  const scheduleId = typeof sub.schedule === "string" ? sub.schedule : sub.schedule?.id;

  const up = PLAN_LIMITS[target].monthly > PLAN_LIMITS[current].monthly;
  if (body.preview) {
    if (!up) return NextResponse.json({ amount: 0 });
    try {
      const preview = await stripe.invoices.createPreview({
        customer: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
        subscription: sub.id,
        subscription_details: { items: [{ id: item.id, price: priceFor(target)! }], proration_behavior: "none", billing_cycle_anchor: { type: "now" } },
      });
      return NextResponse.json({ amount: Math.max(0, preview.amount_due) / 100 });
    } catch {
      return NextResponse.json({ error: "failed" }, { status: 502 });
    }
  }

  try {
    if (up) {
      // A subscription controlled by a schedule cannot change its items, so a pending downgrade is released first.
      // If the payment then fails, the downgrade is put back below, so a failed upgrade changes nothing.
      const pendingPhase = scheduleId ? (await stripe.subscriptionSchedules.retrieve(scheduleId)).phases : null;
      if (scheduleId) await stripe.subscriptionSchedules.release(scheduleId);
      try {
        await stripe.subscriptions.update(sub.id, {
          items: [{ id: item.id, price: priceFor(target)! }],
          proration_behavior: "none",
          billing_cycle_anchor: { type: "now" },
          // Declined card or 3DS needed: Stripe rejects the update instead of switching the plan with an unpaid invoice.
          payment_behavior: "error_if_incomplete",
        });
      } catch (e) {
        if (pendingPhase && pendingPhase.length > 1) {
          const restored = await stripe.subscriptionSchedules.create({ from_subscription: sub.id });
          await stripe.subscriptionSchedules
            .update(restored.id, {
              end_behavior: "release",
              phases: [
                { items: [{ price: priceFor(current)!, quantity: 1 }], start_date: restored.phases[0].start_date, end_date: restored.phases[0].end_date },
                { items: pendingPhase[1].items.map((i) => ({ price: typeof i.price === "string" ? i.price : i.price.id, quantity: 1 })) },
              ],
            })
            .catch(() => {});
        }
        const code = (e as { code?: string }).code;
        const declined = code === "card_declined" || code === "subscription_payment_intent_requires_action" || (e as { type?: string }).type === "StripeCardError";
        await syncSubscription(stripe, sub.id, user.id).catch(() => {});
        return NextResponse.json({ error: declined ? "payment_failed" : "failed" }, { status: declined ? 402 : 502 });
      }
    } else if (target === current) {
      if (scheduleId) await stripe.subscriptionSchedules.release(scheduleId);
    } else {
      const schedule = scheduleId ? await stripe.subscriptionSchedules.retrieve(scheduleId) : await stripe.subscriptionSchedules.create({ from_subscription: sub.id });
      const phase = schedule.phases[0];
      await stripe.subscriptionSchedules.update(schedule.id, {
        end_behavior: "release",
        phases: [
          { items: [{ price: priceFor(current)!, quantity: 1 }], start_date: phase.start_date, end_date: phase.end_date },
          { items: [{ price: priceFor(target)!, quantity: 1 }] },
        ],
      });
    }
  } catch {
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }

  // Reflect the change right away; the webhook will write the same state again.
  await syncSubscription(stripe, sub.id, user.id);
  return NextResponse.json({ ok: true, result: up ? "upgraded" : "scheduled" });
}
