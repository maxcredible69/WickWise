import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client: bypasses Row-Level-Security. Server only, for the analysis route, Stripe webhooks and account deletion.
 * Never import this from a client component and never send its results to the browser unfiltered.
 */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
