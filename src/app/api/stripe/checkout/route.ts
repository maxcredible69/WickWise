import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { userGuard } from "@/lib/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe, priceFor } from "@/lib/stripe";
import { PLAN_LIMITS, type Plan } from "@/lib/types";

/** Starts a Stripe Checkout for a first subscription. Returns the hosted checkout URL. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!user.email_confirmed_at) return NextResponse.json({ error: "email_not_confirmed" }, { status: 403 });
  const refused = await userGuard(request, user.id, "checkout", 10);
  if (refused) return refused;

  const stripe = getStripe();
  const body = (await request.json().catch(() => ({}))) as { plan?: Plan; returnTo?: string; successTo?: string };
  const plan = body.plan;
  if (!stripe || !plan || !(plan in PLAN_LIMITS) || !priceFor(plan)) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const admin = createAdminClient();
  const { data: sub } = await admin.from("subscriptions").select("status,stripe_customer_id").eq("user_id", user.id).single();
  if (sub?.status === "active" || sub?.status === "past_due") return NextResponse.json({ error: "already_subscribed" }, { status: 409 });

  let customerId = sub?.stripe_customer_id ?? null;
  if (!customerId) {
    const customer = await stripe.customers.create({ email: user.email ?? undefined, metadata: { user_id: user.id } });
    customerId = customer.id;
    await admin.from("subscriptions").update({ stripe_customer_id: customerId }).eq("user_id", user.id);
  }

  // Only same-site paths, so the redirect cannot be abused.
  const samePath = (v?: string) => (v && /^\/[a-z0-9/_-]*$/i.test(v) ? v : null);
  const returnTo = samePath(body.returnTo) ?? "/billing";
  const successTo = samePath(body.successTo) ?? returnTo;
  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: user.id,
    line_items: [{ price: priceFor(plan)!, quantity: 1 }],
    subscription_data: { metadata: { user_id: user.id } },
    success_url: `${origin}${successTo}?checkout=success`,
    cancel_url: `${origin}${returnTo}?checkout=cancel`,
    allow_promotion_codes: true,
    // An abandoned session expires after 30 minutes instead of 24 hours, which narrows the double-checkout window.
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
  });
  if (!session.url) return NextResponse.json({ error: "failed" }, { status: 500 });
  return NextResponse.json({ url: session.url });
}
