import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { userGuard } from "@/lib/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";

/** Opens the Stripe customer portal: card, invoices, cancellation. Returns its URL. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const refused = await userGuard(request, user.id, "portal", 10);
  if (refused) return refused;

  const stripe = getStripe();
  if (!stripe) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const { data: sub } = await createAdminClient().from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).single();
  if (!sub?.stripe_customer_id) return NextResponse.json({ error: "no_customer" }, { status: 404 });

  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripe_customer_id,
    return_url: `${origin}/billing`,
    configuration: process.env.STRIPE_PORTAL_CONFIG || undefined,
  });
  return NextResponse.json({ url: session.url });
}
