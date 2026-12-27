import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { userGuard } from "@/lib/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe, syncSubscription } from "@/lib/stripe";

/**
 * Pulls the signed-in user's subscription from Stripe and writes it to `subscriptions`.
 * Used right after Checkout so the plan shows up even when the webhook is late or not reachable (local development).
 * It only reads from Stripe for the user's own customer; the result is the same state the webhook would write.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const refused = await userGuard(request, user.id, "sync", 20);
  if (refused) return refused;

  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const { data: row } = await createAdminClient().from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).single();
  if (!row?.stripe_customer_id) return NextResponse.json({ ok: true, found: false });

  const list = await stripe.subscriptions.list({ customer: row.stripe_customer_id, status: "all", limit: 5 });
  const best = list.data.find((s) => s.status === "active" || s.status === "trialing" || s.status === "past_due") ?? list.data[0];
  if (!best) return NextResponse.json({ ok: true, found: false });
  await syncSubscription(stripe, best, user.id);
  return NextResponse.json({ ok: true, found: true });
}
