import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { userGuard } from "@/lib/guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";

/** Deletes the signed-in user's account with all data: the Stripe customer (which cancels the subscription at once), chart files, then the auth user (rows cascade). */
export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const refused = await userGuard(request, user.id, "delete", 5);
  if (refused) return refused;

  const admin = createAdminClient();

  // Billing first: deleting the Stripe customer cancels the subscription right away, so nobody keeps paying for a deleted account.
  // If Stripe fails we stop here and the user can try again.
  const stripe = getStripe();
  const { data: sub } = await admin.from("subscriptions").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  if (stripe && sub?.stripe_customer_id) {
    try {
      await stripe.customers.del(sub.stripe_customer_id);
    } catch (e) {
      if ((e as { code?: string }).code !== "resource_missing") return NextResponse.json({ error: "billing_failed" }, { status: 502 });
    }
  }

  // Remove every chart file under {user_id}/ first, page by page. If storage fails we stop, so no files are orphaned
  // behind a deleted account, and the user can try again.
  for (let round = 0; round < 100; round++) {
    const { data: files, error: listError } = await admin.storage.from("charts").list(user.id, { limit: 1000 });
    if (listError) return NextResponse.json({ error: "delete_failed" }, { status: 500 });
    if (!files?.length) break;
    const { error: removeError } = await admin.storage.from("charts").remove(files.map((f) => `${user.id}/${f.name}`));
    if (removeError) return NextResponse.json({ error: "delete_failed" }, { status: 500 });
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: "delete_failed" }, { status: 500 });
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
