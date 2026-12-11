"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { formatDate, formatMoney } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/types";
import { SelectField, TextField } from "@/components/Field";
import { StatRow } from "@/components/StatRow";
import { Icon } from "@/components/Icon";

const STATUS_LABEL = { active: "Active", past_due: "Past due", canceled: "Canceled", none: "No plan" } as const;

export default function AdminPage() {
  const store = useStore();
  const [q, setQ] = useState("");
  const [plan, setPlan] = useState("");

  if (!store.user?.isAdmin) {
    return (
      <div className="ww-empty">
        <h1 className="headline" style={{ color: "var(--ink)" }}>
          No access
        </h1>
        <p className="body" style={{ marginTop: "var(--space-3)" }}>
          The admin area is only available to operator accounts.
        </p>
      </div>
    );
  }

  const users = store.adminUsers;
  const paying = users.filter((u) => u.plan && u.status === "active" && !u.suspended);
  const revenue = paying.reduce((s, u) => s + (u.plan ? PLAN_LIMITS[u.plan].price : 0), 0);
  const cost = users.reduce((s, u) => s + u.aiCostThisMonth, 0);
  const analyses = users.reduce((s, u) => s + u.analysesThisMonth, 0);
  const margin = revenue > 0 ? ((revenue - cost) / revenue) * 100 : null;

  const rows = users.filter(
    (u) => (!q || `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase())) && (!plan || (u.plan ?? "none") === plan),
  );

  return (
    <>
      <div className="ww-pagehead">
        <div>
          <h1 className="headline">Admin</h1>
          <p className="body ww-muted">Users, usage and AI cost for the current month. Demo data.</p>
        </div>
      </div>

      <section className="ww-section">
        <StatRow
          items={[
            { label: "Subscription revenue", value: formatMoney(revenue), note: `${paying.length} active paying users` },
            { label: "AI cost", value: formatMoney(cost), note: `${analyses} analyses` },
            { label: "Gross margin", value: margin === null ? "–" : `${margin.toFixed(1)}%` },
            { label: "Cost per analysis", value: analyses ? formatMoney(cost / analyses) : "–", note: "Average, tokens in and out" },
          ]}
        />
      </section>

      <div className="ww-filters" style={{ paddingTop: 0 }}>
        <TextField label="Search" placeholder="Name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <SelectField label="Plan" value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option value="">All</option>
          <option value="pro">Pro</option>
          <option value="ultra">Ultra</option>
          <option value="none">No plan</option>
        </SelectField>
      </div>

      <div className="ww-table-scroll">
        <table className="ww-table body-sm">
          <thead>
            <tr className="caption">
              <th>User</th>
              <th>Plan</th>
              <th>Status</th>
              <th>Signed up</th>
              <th className="is-num">Analyses</th>
              <th className="is-num">AI cost</th>
              <th>Access</th>
              <th>
                <span className="ww-sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => {
              const limit = u.plan ? PLAN_LIMITS[u.plan].monthly : 0;
              const near = limit > 0 && u.analysesThisMonth / limit >= 0.9;
              return (
                <tr key={u.id}>
                  <td>
                    {u.name}
                    <br />
                    <span className="caption ww-muted">{u.email}</span>
                  </td>
                  <td>{u.plan ? PLAN_LIMITS[u.plan].label : "–"}</td>
                  <td className={u.status === "past_due" ? "" : "ww-muted"} style={u.status === "past_due" ? { color: "var(--caution)" } : undefined}>
                    {STATUS_LABEL[u.status]}
                  </td>
                  <td className="ww-num">{formatDate(u.createdAt)}</td>
                  <td className="is-num ww-num" style={near ? { color: "var(--caution)" } : undefined}>
                    {u.analysesThisMonth}
                    {limit ? ` of ${limit}` : ""}
                    {near && <span className="ww-sr-only"> near limit</span>}
                  </td>
                  <td className="is-num ww-num">{formatMoney(u.aiCostThisMonth)}</td>
                  <td>
                    {u.suspended ? (
                      <span className="ww-result ww-result--loss">
                        <Icon name="cross" /> Suspended
                      </span>
                    ) : (
                      <span className="ww-muted">Allowed</span>
                    )}
                  </td>
                  <td className="is-num">
                    <button type="button" className="ww-button ww-button--secondary ww-button--sm label" onClick={() => store.toggleSuspend(u.id)}>
                      {u.suspended ? "Unsuspend" : "Suspend"}
                      <span className="ww-sr-only"> {u.name}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="ww-section">
        <h2 className="title">Demo data</h2>
        <p className="body ww-muted" style={{ marginBottom: "var(--space-4)" }}>
          Restore the seeded demo state for all pages.
        </p>
        <button type="button" className="ww-button ww-button--secondary label" onClick={() => store.resetDemo()}>
          Reset demo data
        </button>
      </section>
    </>
  );
}
