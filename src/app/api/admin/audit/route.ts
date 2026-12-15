import { createAdminClient } from "@/lib/supabase/admin";
import { adminJson, adminNotFound, adminRateLimit, getAdmin } from "@/lib/admin";
import type { AdminAuditEntry } from "@/lib/admin-types";

export const dynamic = "force-dynamic";

/** The latest admin actions. Admin only. */
export async function GET() {
  const admin = await getAdmin();
  if (!admin) return adminNotFound();
  const limited = await adminRateLimit(admin, "read");
  if (limited) return limited;
  const { data, error } = await createAdminClient().from("admin_audit_log").select("id,created_at,admin_email,action,target_email,detail").order("id", { ascending: false }).limit(30);
  if (error) return adminJson({ error: "failed" }, 500);
  const entries: AdminAuditEntry[] = (data ?? []).map((r) => ({ id: r.id, createdAt: r.created_at, adminEmail: r.admin_email, action: r.action, targetEmail: r.target_email, detail: (r.detail ?? {}) as Record<string, unknown> }));
  return adminJson({ entries });
}
