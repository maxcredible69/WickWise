import type { Plan } from "./types";

/** One user as the admin area sees them. */
export interface AdminRow {
  id: string;
  name: string;
  email: string;
  plan: Plan | null;
  status: "active" | "past_due" | "canceled" | "none";
  createdAt: string;
  lastSignInAt: string | null;
  analysesThisMonth: number;
  aiCostThisMonth: number;
  analysesTotal: number;
  aiCostTotal: number;
  lastAnalysisAt: string | null;
  suspended: boolean;
  isAdmin: boolean;
}

export interface AdminSummary {
  users: number;
  suspended: number;
  paying: number;
  byPlan: Record<Plan, number>;
  /** Monthly recurring revenue of the active plans, in dollars (list prices, before Stripe fees). */
  mrr: number;
  analysesThisMonth: number;
  aiCostThisMonth: number;
  aiCostTotal: number;
}

export interface AdminAuditEntry {
  id: number;
  createdAt: string;
  adminEmail: string;
  action: string;
  targetEmail: string | null;
  detail: Record<string, unknown>;
}
