import { createAdminClient } from "@/lib/supabase/admin";
import { adminJson, adminNotFound, adminRateLimit, getAdmin, sameOrigin, writeAudit } from "@/lib/admin";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Suspends or reactivates a user. A suspended user cannot run analyses.
 * Checks, in this order: admin, same origin, valid id, not yourself, target exists, target is not an admin.
 * The audit entry is written first: if it cannot be written, nothing changes.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdmin();
  if (!admin) return adminNotFound();
  if (!sameOrigin(request)) return adminJson({ error: "bad_origin" }, 403);
  const limited = await adminRateLimit(admin, "write");
  if (limited) return limited;

  const { id } = await params;
  if (!UUID.test(id)) return adminJson({ error: "bad_request" }, 400);
  if (id === admin.userId) return adminJson({ error: "not_yourself" }, 400);

  const body = (await request.json().catch(() => ({}))) as { suspended?: unknown; reason?: unknown };
  if (typeof body.suspended !== "boolean") return adminJson({ error: "bad_request" }, 400);
  const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : "";

  const db = createAdminClient();
  const { data: target } = await db.from("profiles").select("is_admin,suspended").eq("id", id).maybeSingle();
  if (!target) return adminJson({ error: "not_found" }, 404);
  if (target.is_admin) return adminJson({ error: "target_is_admin" }, 400);

  const { data: authUser } = await db.auth.admin.getUserById(id);
  const targetEmail = authUser?.user?.email ?? null;

  const logged = await writeAudit({
    adminId: admin.userId,
    adminEmail: admin.email,
    action: body.suspended ? "suspend_user" : "unsuspend_user",
    targetUserId: id,
    targetEmail,
    detail: reason ? { reason } : {},
  });
  if (!logged) return adminJson({ error: "audit_failed" }, 500);

  const { error } = await db.from("profiles").update({ suspended: body.suspended }).eq("id", id);
  if (error) return adminJson({ error: "failed" }, 500);

  // A suspended user's open session must stop working too: the ban blocks token refresh and new sign-ins at Supabase,
  // and the middleware refuses pages and API calls for a suspended profile right away (the access token itself lives up to an hour).
  const { error: banError } = await db.auth.admin.updateUserById(id, { ban_duration: body.suspended ? "876000h" : "none" });
  if (banError) {
    await db.from("profiles").update({ suspended: !body.suspended }).eq("id", id); // keep both in step: undo
    return adminJson({ error: "failed" }, 500);
  }
  return adminJson({ ok: true, suspended: body.suspended });
}
