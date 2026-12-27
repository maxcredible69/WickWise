import "server-only";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * CSRF defence for changes: the request must come from this site itself.
 * Browsers send Sec-Fetch-Site and page scripts cannot forge it, so it decides when present. Older browsers fall back to
 * comparing Origin with the request host or NEXT_PUBLIC_SITE_URL (the host header alone can differ behind a proxy).
 */
export function sameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const host = new URL(origin).host;
    const allowed = [request.headers.get("x-forwarded-host"), request.headers.get("host")];
    if (process.env.NEXT_PUBLIC_SITE_URL) allowed.push(new URL(process.env.NEXT_PUBLIC_SITE_URL).host);
    return allowed.includes(host);
  } catch {
    return false;
  }
}

/**
 * Per-user limit for routes that call Stripe (`hit_rate_limit`, migration 20261215000002). Returns a response to send
 * when the request is refused (cross-site or over the limit), otherwise null.
 */
export async function userGuard(request: Request, userId: string, key: string, maxPerMinute = 20): Promise<NextResponse | null> {
  if (!sameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { data, error } = await createAdminClient().rpc("hit_rate_limit", { p_key: `user:${key}:${userId}`, p_window_seconds: 60, p_max: maxPerMinute });
  if (error) return NextResponse.json({ error: "failed" }, { status: 503 });
  if (data !== true) return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": "30" } });
  return null;
}
