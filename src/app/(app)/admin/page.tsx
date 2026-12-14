"use client";

import { useCallback, useEffect, useState } from "react";
import { formatMoney } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/types";
import type { AdminAuditEntry, AdminRow, AdminSummary } from "@/lib/admin-types";
import { Dialog } from "@/components/Dialog";
import { useToast } from "@/components/Toast";
import { useStore } from "@/lib/store";
import "../../../styles/admin.css";

const STATUS = {
  active: { label: "Active", cls: "ok" },
  past_due: { label: "Past due", cls: "warn" },
  canceled: { label: "Canceled", cls: "off" },
  none: { label: "No plan", cls: "off" },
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

  // The search runs after a short pause, so not every keystroke hits the server.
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
    if (store.user?.isAdmin) load();
  }, [load, store.user?.isAdmin]);
  useEffect(() => {
    if (store.user?.isAdmin && !error) loadAudit();
  }, [loadAudit, store.user?.isAdmin, error]);

  async function confirmChange() {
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
      <div className="wd-dash">
        <header className="wd-head">
          <div>
            <h1>No access</h1>
            <p>The admin area is only available to operator accounts.</p>
          </div>
        </header>
      </div>
    );
  }

  const s = data?.summary;
  const margin = s && s.mrr > 0 ? ((s.mrr - s.aiCostThisMonth) / s.mrr) * 100 : null;

  return (
    <div className="wd-dash">
      <header className="wd-head">
        <div>
          <h1>Admin</h1>
          <p>This month at a glance. Every change is written to the audit log.</p>
        </div>
      </header>

      {error === "failed" && (
        <p className="wm-error" role="alert">
          Could not load the data. Try again in a moment.
        </p>
      )}

      <section className="wd-panel" aria-label="Overview">
        <dl className="wd-stats wm-stats">
          <div>
            <dt>Monthly revenue</dt>
            <dd className="wd-stats__value">{s ? formatMoney(s.mrr) : "–"}</dd>
            <dd className="wd-stats__note">{s ? `${s.paying} paying, list prices` : " "}</dd>
          </div>
          <div>
            <dt>AI cost</dt>
            <dd className="wd-stats__value">{s ? formatMoney(s.aiCostThisMonth) : "–"}</dd>
            <dd className="wd-stats__note">{s ? `${s.analysesThisMonth} analyses${s.analysesThisMonth ? `, ${formatMoney(s.aiCostThisMonth / s.analysesThisMonth)} each` : ""}` : " "}</dd>
          </div>
          <div>
            <dt>Margin</dt>
            <dd className="wd-stats__value">{margin === null ? "–" : `${margin.toFixed(0)}%`}</dd>
            <dd className="wd-stats__note">Revenue minus AI cost</dd>
          </div>
          <div>
            <dt>Users</dt>
            <dd className="wd-stats__value">{s ? s.users : "–"}</dd>
            <dd className="wd-stats__note">{s ? `${s.byPlan.standard} Standard · ${s.byPlan.pro} Pro · ${s.byPlan.ultra} Ultra` : " "}</dd>
          </div>
        </dl>
      </section>

      <section className="wd-panel" aria-label="Users">
        <div className="wm-bar">
          <input className="wm-input wm-search" type="search" placeholder="Search name or email" aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} />
          <select
            className="wm-input"
            aria-label="Filter by plan"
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
          </select>
          <select
            className="wm-input"
            aria-label="Sort users"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="created">Newest first</option>
            <option value="cost">Most AI cost</option>
            <option value="analyses">Most analyses</option>
            <option value="name">Name</option>
          </select>
        </div>

        <div className="wd-scroll">
          <table className="wd-table wm-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Plan</th>
                <th>Status</th>
                <th className="wm-num">Analyses</th>
                <th className="wm-num">AI cost</th>
                <th>
                  <span className="wm-sr">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {(data?.rows ?? []).map((u) => {
                const limit = u.plan ? PLAN_LIMITS[u.plan].monthly : 0;
                const st = STATUS[u.status];
                return (
                  <tr key={u.id}>
                    <td>
                      <b className="wm-name">{u.name || u.email}</b>
                      {u.name && <span className="wm-mail">{u.email}</span>}
                    </td>
                    <td>{u.plan ? PLAN_LIMITS[u.plan].label : "–"}</td>
                    <td>
                      <span className={`wm-st wm-st--${u.suspended ? "bad" : st.cls}`}>{u.suspended ? "Suspended" : st.label}</span>
                      {u.isAdmin && <span className="wm-tag">Admin</span>}
                    </td>
                    <td className="wm-num">
                      {u.analysesThisMonth}
                      {limit ? <span className="wm-mail"> / {limit}</span> : ""}
                    </td>
                    <td className="wm-num">{formatMoney(u.aiCostThisMonth)}</td>
                    <td className="wm-act">
                      {u.isAdmin || u.id === store.user?.id ? null : (
                        <button type="button" className="wm-btn" onClick={() => setTarget(u)}>
                          {u.suspended ? "Reactivate" : "Suspend"}
                          <span className="wm-sr"> {u.email}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {data && data.rows.length === 0 && <p className="wm-empty">No users found.</p>}
        </div>

        {data && data.pages > 1 && (
          <div className="wm-pager">
            <span>
              Page {data.page} of {data.pages} · {data.total} users
            </span>
            <span className="wm-pager__btns">
              <button type="button" className="wm-btn" disabled={data.page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <button type="button" className="wm-btn" disabled={data.page >= data.pages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </span>
          </div>
        )}
      </section>

      <section className="wd-panel" aria-label="Audit log">
        <h2>Audit log</h2>
        <p className="wm-sub">The latest admin actions. The log cannot be edited or deleted.</p>
        {audit.length === 0 ? (
          <p className="wm-empty">Nothing yet.</p>
        ) : (
          <ul className="wm-log">
            {audit.slice(0, 10).map((a) => (
              <li key={a.id}>
                <span className="wm-mail">{new Date(a.createdAt).toLocaleString()}</span>
                <span>
                  <b>{ACTIONS[a.action] ?? a.action}</b>
                  {a.targetEmail ? ` ${a.targetEmail}` : ""}
                  {typeof a.detail.reason === "string" && a.detail.reason ? <span className="wm-mail"> · {a.detail.reason}</span> : null}
                </span>
                <span className="wm-mail">{a.adminEmail}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={!!target} onClose={() => (busy ? undefined : setTarget(null))} title={target ? `${target.suspended ? "Reactivate" : "Suspend"} this user?` : ""}>
        {target && (
          <>
            <p>
              <b>{target.email}</b>
              {target.suspended ? " can run analyses again." : " can no longer run analyses. Their data and subscription stay as they are, and nothing is refunded."}
            </p>
            <label className="wm-field">
              <span>Note for the audit log (optional)</span>
              <input className="wm-input" value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />
            </label>
            <div className="wm-dialog-btns">
              <button type="button" className="wm-btn wm-btn--primary" disabled={busy} onClick={confirmChange}>
                {target.suspended ? "Reactivate" : "Suspend"}
              </button>
              <button type="button" className="wm-btn" disabled={busy} onClick={() => setTarget(null)}>
                Cancel
              </button>
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}
