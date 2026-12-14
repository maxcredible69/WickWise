import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe, priceFor, syncSubscription } from "@/lib/stripe";
import { PLAN_LIMITS, type Plan } from "@/lib/types";

/**
 * Plan change for an active subscriber.
 * Upgrade: immediately, prorated, the difference is invoiced now.
 * Downgrade: scheduled for the end of the paid period (a subscription schedule with a second phase).
 * Choosing the current plan again cancels a scheduled downgrade.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const stripe = getStripe();
  const body = (await request.json().catch(() => ({}))) as { plan?: Plan };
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
  try {
    if (up) {
      if (scheduleId) await stripe.subscriptionSchedules.release(scheduleId); // drop a pending downgrade first
      await stripe.subscriptions.update(sub.id, {
        items: [{ id: item.id, price: priceFor(target)! }],
        proration_behavior: "always_invoice",
      });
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
  await syncSubscription(stripe, await stripe.subscriptions.retrieve(sub.id), user.id);
  return NextResponse.json({ ok: true, result: up ? "upgraded" : "scheduled" });
}
