import { createAdminClient } from "@/lib/supabase/admin";
import { adminJson, adminNotFound, adminRateLimit, getAdmin } from "@/lib/admin";
import type { AdminRow, AdminSummary } from "@/lib/admin-types";
import { PLAN_LIMITS, type Plan } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;
const PLANS = ["standard", "pro", "ultra", "none"];
const SORTS = ["created", "cost", "analyses", "name"] as const;

interface Raw {
  id: string;
  name: string;
  email: string;
  plan: Plan | null;
  status: AdminRow["status"];
  created_at: string;
  last_sign_in_at: string | null;
  analyses_this_month: number;
  ai_cost_this_month: number | string;
  analyses_total: number;
  ai_cost_total: number | string;
  last_analysis_at: string | null;
  suspended: boolean;
  is_admin: boolean;
}

/** Users with usage and AI cost, plus the totals for the overview. Admin only; everything else gets a 404. */
export async function GET(request: Request) {
  const admin = await getAdmin();
  if (!admin) return adminNotFound();
  const limited = await adminRateLimit(admin, "read");
  if (limited) return limited;

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100).toLowerCase();
  const planParam = url.searchParams.get("plan") ?? "";
  const plan = PLANS.includes(planParam) ? planParam : "";
  const sortParam = url.searchParams.get("sort") ?? "created";
  const sort = (SORTS as readonly string[]).includes(sortParam) ? (sortParam as (typeof SORTS)[number]) : "created";
  const page = Math.max(1, Math.min(10000, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1));

  const { data, error } = await createAdminClient().rpc("admin_user_rows");
  if (error) return adminJson({ error: "failed" }, 500);

  const all: AdminRow[] = ((data ?? []) as Raw[]).map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    plan: r.plan,
    status: r.status,
    createdAt: r.created_at,
    lastSignInAt: r.last_sign_in_at,
    analysesThisMonth: r.analyses_this_month,
    aiCostThisMonth: Number(r.ai_cost_this_month),
    analysesTotal: r.analyses_total,
    aiCostTotal: Number(r.ai_cost_total),
    lastAnalysisAt: r.last_analysis_at,
    suspended: r.suspended,
    isAdmin: r.is_admin,
  }));

  const byPlan: Record<Plan, number> = { standard: 0, pro: 0, ultra: 0 };
  let mrr = 0;
  let paying = 0;
  for (const u of all) {
    if (u.plan && u.status === "active" && !u.suspended) {
      byPlan[u.plan] += 1;
      mrr += PLAN_LIMITS[u.plan].price;
      paying += 1;
    }
  }
  const summary: AdminSummary = {
    users: all.length,
    suspended: all.filter((u) => u.suspended).length,
    paying,
    byPlan,
    mrr: Math.round(mrr * 100) / 100,
    analysesThisMonth: all.reduce((s, u) => s + u.analysesThisMonth, 0),
    aiCostThisMonth: all.reduce((s, u) => s + u.aiCostThisMonth, 0),
    aiCostTotal: all.reduce((s, u) => s + u.aiCostTotal, 0),
  };

  const filtered = all.filter((u) => (!q || `${u.name} ${u.email}`.toLowerCase().includes(q)) && (!plan || (u.plan ?? "none") === plan));
  filtered.sort((a, b) => {
    if (sort === "cost") return b.aiCostThisMonth - a.aiCostThisMonth;
    if (sort === "analyses") return b.analysesThisMonth - a.analysesThisMonth;
    if (sort === "name") return a.name.localeCompare(b.name);
    return b.createdAt.localeCompare(a.createdAt);
  });
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return adminJson({ summary, rows, total: filtered.length, page, pages });
}
