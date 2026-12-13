import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Deletes the signed-in user's account with all data: chart files, then the auth user (rows cascade). */
export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admin = createAdminClient();
  // Remove every chart file under {user_id}/ first.
  const { data: files } = await admin.storage.from("charts").list(user.id, { limit: 1000 });
  if (files?.length) await admin.storage.from("charts").remove(files.map((f) => `${user.id}/${f.name}`));

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: "delete_failed" }, { status: 500 });
  await supabase.auth.signOut();
  return NextResponse.json({ ok: true });
}
