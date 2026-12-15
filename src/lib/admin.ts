import "server-only";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isAllowedAdminEmail } from "@/lib/admin-email";

export interface AdminContext {
  userId: string;
  email: string;
}

/**
 * The one place that decides who is an admin. Every admin page and API route calls this, whatever the middleware did.
 * All of these must hold:
 *  1. a valid session (getUser asks Supabase, the cookie alone is not trusted)
 *  2. a confirmed e-mail that is on the ADMIN_EMAILS list
 *  3. profiles.is_admin is true and the account is not suspended (read with the service role, not through the browser's rights)
 *  4. with ADMIN_REQUIRE_MFA=true: the session passed a second factor (aal2)
 */
export async function getAdmin(): Promise<AdminContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email || !user.email_confirmed_at) return null;
  if (!isAllowedAdminEmail(user.email)) return null;

  const { data: profile } = await createAdminClient().from("profiles").select("is_admin,suspended").eq("id", user.id).maybeSingle();
  if (!profile?.is_admin || profile.suspended) return null;

  if (process.env.ADMIN_REQUIRE_MFA === "true") {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== "aal2") return null;
  }
  return { userId: user.id, email: user.email };
}

/**
 * Rate limit per admin (database counter, holds across serverless instances): reads 120 per minute, changes 20 per minute.
 * Fails closed: if the counter cannot be reached the request is refused.
 * Returns a 429 response when over the limit, otherwise null.
 */
export async function adminRateLimit(admin: AdminContext, kind: "read" | "write"): Promise<NextResponse | null> {
  const max = kind === "write" ? 20 : 120;
  const { data, error } = await createAdminClient().rpc("hit_rate_limit", { p_key: `admin:${kind}:${admin.userId}`, p_window_seconds: 60, p_max: max });
  if (error || data !== true) {
    return new NextResponse(JSON.stringify({ error: error ? "failed" : "rate_limited" }), {
      status: error ? 503 : 429,
      headers: { ...NO_STORE, "content-type": "application/json", "Retry-After": "30" },
    });
  }
  return null;
}

/** CSRF defence for changes: the request must come from this site itself. */
export function sameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

const NO_STORE = { "Cache-Control": "no-store, max-age=0", "X-Robots-Tag": "noindex, nofollow" };

/** JSON that is never cached. */
export const adminJson = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

/** Non-admins and signed-out visitors get a plain 404: the admin API does not confirm that it exists. */
export const adminNotFound = () => new NextResponse(JSON.stringify({ error: "not_found" }), { status: 404, headers: { ...NO_STORE, "content-type": "application/json" } });

export async function writeAudit(entry: { adminId: string | null; adminEmail: string; action: string; targetUserId?: string | null; targetEmail?: string | null; detail?: Record<string, unknown> }) {
  const { error } = await createAdminClient()
    .from("admin_audit_log")
    .insert({
      admin_id: entry.adminId,
      admin_email: entry.adminEmail,
      action: entry.action,
      target_user_id: entry.targetUserId ?? null,
      target_email: entry.targetEmail ?? null,
      detail: entry.detail ?? {},
    });
  return !error;
}
