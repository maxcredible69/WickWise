import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLAN_LIMITS, type Plan } from "@/lib/types";

/**
 * Development stand-in for Stripe: sets the signed-in user's plan without a payment.
 * Disabled in production. Replaced by Stripe Checkout and the webhook (see PLAN.md, phase 3).
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") return NextResponse.json({ error: "not_found" }, { status: 404 });
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { action?: "choose" | "change" | "cancel"; plan?: Plan };
  const admin = createAdminClient();
  const { data: cur } = await admin.from("subscriptions").select("plan,status").eq("user_id", user.id).single();
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());

  let patch: Record<string, unknown> | null = null;
  if (body.action === "choose" && body.plan && body.plan in PLAN_LIMITS) {
    patch = { plan: body.plan, status: "active", period_start: now.toISOString(), period_end: end.toISOString(), pending_plan: null };
  } else if (body.action === "change" && body.plan && body.plan in PLAN_LIMITS && cur?.plan) {
    const up = PLAN_LIMITS[body.plan].monthly > PLAN_LIMITS[cur.plan as Plan].monthly;
    patch = up ? { plan: body.plan, pending_plan: null } : { pending_plan: body.plan === cur.plan ? null : body.plan };
  } else if (body.action === "cancel") {
    patch = { status: "canceled" };
  }
  if (!patch) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const { error } = await admin.from("subscriptions").update({ ...patch, updated_at: now.toISOString() }).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "failed" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
