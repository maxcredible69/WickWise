"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Cpu, DollarSign, Percent, Users } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/types";
import type { AdminAuditEntry, AdminRow, AdminSummary } from "@/lib/admin-types";
import { Dialog } from "@/components/Dialog";
import { SelectField, TextField } from "@/components/Field";
import { useToast } from "@/components/Toast";
import { useStore } from "@/lib/store";
import { Badge, Card, CardContent, CardHeader, EmptyState, PageHeader, StatCard } from "@/components/ui";

const STATUS = {
  active: { label: "Active", variant: "buy" },
  past_due: { label: "Past due", variant: "warn" },
  canceled: { label: "Canceled", variant: "secondary" },
  none: { label: "No plan", variant: "outline" },
} as const;

const ACTIONS: Record<string, string> = {
  suspend_user: "Suspended",
  unsuspend_user: "Reactivated",
  grant_admin: "Admin granted",
  revoke_admin: "Admin removed",
};

interface Page {
  summary: AdminSummary;
  rows: AdminRow[];
  total: number;
  page: number;
  pages: number;
}

/** Admin area. All data comes from /api/admin/*, which re-checks on the server who is asking. Nothing here is a security boundary. */
export default function AdminPage() {
  const store = useStore();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [plan, setPlan] = useState("");
  const [sort, setSort] = useState("created");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page | null>(null);
  const [audit, setAudit] = useState<AdminAuditEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<AdminRow | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  // Search is applied after a short pause, so each keystroke does not hit the server.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setQuery(q);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ q: query, plan, sort, page: String(page) });
    const res = await fetch(`/api/admin/users?${params}`, { cache: "no-store" });
    if (!res.ok) {
      setError(res.status === 404 ? "no_access" : "failed");
      return;
    }
    setError(null);
    setData((await res.json()) as Page);
  }, [query, plan, sort, page]);

  const loadAudit = useCallback(async () => {
    const res = await fetch("/api/admin/audit", { cache: "no-store" });
    if (res.ok) setAudit(((await res.json()) as { entries: AdminAuditEntry[] }).entries);
  }, []);

  useEffect(() => {
    if (!store.user?.isAdmin) return;
    load();
  }, [load, store.user?.isAdmin]);
  useEffect(() => {
    if (store.user?.isAdmin && !error) loadAudit();
  }, [loadAudit, store.user?.isAdmin, error]);

  async function confirmSuspend() {
    if (!target || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${target.id}/suspend`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ suspended: !target.suspended, reason }),
      });
      if (!res.ok) throw new Error();
      toast(target.suspended ? "User reactivated." : "User suspended.");
      setTarget(null);
      setReason("");
      await Promise.all([load(), loadAudit()]);
    } catch {
      toast("Could not change the user. Nothing was changed.", "error");
    } finally {
      setBusy(false);
    }
  }

  if (!store.user?.isAdmin || error === "no_access") {
    return (
      <Card>
        <EmptyState title="No access" description="The admin area is only available to operator accounts." />
      </Card>
    );
  }

  const s = data?.summary;
  const margin = s && s.mrr > 0 ? ((s.mrr - s.aiCostThisMonth) / s.mrr) * 100 : null;

  return (
    <>
      <PageHeader title="Admin" description="Users, usage and AI cost for the current month. Every change is written to the audit log." />

      {error === "failed" && (
        <Card>
          <EmptyState title="Could not load the data" description="Try again in a moment." />
        </Card>
      )}

      <div className="ui-grid-4">
        <StatCard label="Monthly revenue" icon={<DollarSign />} value={s ? formatMoney(s.mrr) : "–"} note={s ? `${s.paying} paying users, list prices` : "Loading"} />
        <StatCard label="AI cost" icon={<Cpu />} value={s ? formatMoney(s.aiCostThisMonth) : "–"} note={s ? `${s.analysesThisMonth} analyses this month` : undefined} />
        <StatCard label="Gross margin" icon={<Percent />} value={margin === null ? "–" : `${margin.toFixed(1)}%`} note="Revenue minus AI cost" />
        <StatCard label="Cost per analysis" icon={<Activity />} value={s && s.analysesThisMonth ? formatMoney(s.aiCostThisMonth / s.analysesThisMonth) : "–"} note="Tokens in and out" />
        <StatCard
          label="Users"
          icon={<Users />}
          value={s ? s.users : "–"}
          note={s ? `Standard ${s.byPlan.standard} · Pro ${s.byPlan.pro} · Ultra ${s.byPlan.ultra}${s.suspended ? ` · ${s.suspended} suspended` : ""}` : undefined}
        />
      </div>

      <Card>
        <CardContent className="ui-form-grid">
          <TextField label="Search" placeholder="Name or email…" value={q} onChange={(e) => setQ(e.target.value)} />
          <SelectField
            label="Plan"
            value={plan}
            onChange={(e) => {
              setPlan(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All plans</option>
            <option value="standard">Standard</option>
            <option value="pro">Pro</option>
            <option value="ultra">Ultra</option>
            <option value="none">No plan</option>
          </SelectField>
          <SelectField
            label="Sort by"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="created">Newest first</option>
            <option value="cost">AI cost this month</option>
            <option value="analyses">Analyses this month</option>
            <option value="name">Name</option>
          </SelectField>
        </CardContent>
        <CardContent flush>
          <div className="ui-table-wrap" style={{ borderTop: "1px solid var(--ui-border)" }}>
            <table className="ui-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Plan</th>
                  <th>Status</th>
                  <th>Signed up</th>
                  <th>Last seen</th>
                  <th className="is-num">Analyses</th>
                  <th className="is-num">AI cost</th>
                  <th>
                    <span className="ui-sr">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(data?.rows ?? []).map((u) => {
                  const limit = u.plan ? PLAN_LIMITS[u.plan].monthly : 0;
                  const near = limit > 0 && u.analysesThisMonth / limit >= 0.9;
                  return (
                    <tr key={u.id}>
                      <td>
                        <p className="ui-medium">{u.name || "–"}</p>
                        <p className="ui-xs ui-muted">{u.email}</p>
                      </td>
                      <td>{u.plan ? PLAN_LIMITS[u.plan].label : "–"}</td>
                      <td>
                        <span style={{ display: "inline-flex", gap: 6 }}>
                          <Badge variant={STATUS[u.status].variant}>{STATUS[u.status].label}</Badge>
                          {u.suspended && <Badge variant="sell">Suspended</Badge>}
                          {u.isAdmin && <Badge variant="outline">Admin</Badge>}
                        </span>
                      </td>
                      <td className="ui-num ui-muted">{formatDate(u.createdAt)}</td>
                      <td className="ui-num ui-muted">{u.lastSignInAt ? formatDate(u.lastSignInAt) : "–"}</td>
                      <td className="is-num">
                        {u.analysesThisMonth}
                        {limit ? <span className="ui-muted"> / {limit}</span> : ""}
                        {near && (
                          <>
                            {" "}
                            <Badge variant="warn">Near limit</Badge>
                          </>
                        )}
                      </td>
                      <td className="is-num">{formatMoney(u.aiCostThisMonth)}</td>
                      <td className="is-num">
                        {u.isAdmin || u.id === store.user?.id ? null : (
                          <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => setTarget(u)}>
                            {u.suspended ? "Reactivate" : "Suspend"}
                            <span className="ui-sr"> {u.email}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {data && data.rows.length === 0 && (
                  <tr>
                    <td colSpan={8}>
                      <EmptyState title="No users found" description="Change the search or the plan filter." />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
        {data && data.pages > 1 && (
          <CardContent>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <p className="ui-muted">
                Page {data.page} of {data.pages} · {data.total} users
              </p>
              <span style={{ display: "inline-flex", gap: 8 }}>
                <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" disabled={data.page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </button>
                <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" disabled={data.page >= data.pages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </button>
              </span>
            </div>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader title="Audit log" description="The latest admin actions. The log cannot be edited or deleted." />
        <CardContent flush>
          <div className="ui-table-wrap" style={{ borderTop: "1px solid var(--ui-border)" }}>
            <table className="ui-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Admin</th>
                  <th>Action</th>
                  <th>User</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((a) => (
                  <tr key={a.id}>
                    <td className="ui-num ui-muted">{new Date(a.createdAt).toLocaleString()}</td>
                    <td>{a.adminEmail}</td>
                    <td>{ACTIONS[a.action] ?? a.action}</td>
                    <td>{a.targetEmail ?? "–"}</td>
                    <td className="ui-muted">{typeof a.detail.reason === "string" ? a.detail.reason : ""}</td>
                  </tr>
                ))}
                {audit.length === 0 && (
                  <tr>
                    <td colSpan={5}>
                      <EmptyState title="Nothing yet" description="Suspending or reactivating a user shows up here." />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!target} onClose={() => (busy ? undefined : setTarget(null))} title={target ? `${target.suspended ? "Reactivate" : "Suspend"} this user?` : ""}>
        {target && (
          <>
            <p>
              <b>{target.email}</b>
              {target.suspended ? " can run analyses again." : " can no longer run analyses. Their data and subscription stay as they are, and nothing is refunded."}
            </p>
            <TextField label="Note for the audit log (optional)" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="ui-btn" disabled={busy} onClick={confirmSuspend}>
                {target.suspended ? "Reactivate" : "Suspend"}
              </button>
              <button type="button" className="ui-btn ui-btn--outline" disabled={busy} onClick={() => setTarget(null)}>
                Cancel
              </button>
            </div>
          </>
        )}
      </Dialog>
    </>
  );
}
