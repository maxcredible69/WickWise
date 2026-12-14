"use client";

import { useState } from "react";
import { Activity, Cpu, DollarSign, Percent } from "lucide-react";
import { useStore } from "@/lib/store";
import { formatDate, formatMoney } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/types";
import { SelectField, TextField } from "@/components/Field";
import { Badge, Card, CardContent, CardFooter, CardHeader, EmptyState, PageHeader, StatCard } from "@/components/ui";

const STATUS = {
  active: { label: "Active", variant: "buy" },
  past_due: { label: "Past due", variant: "warn" },
  canceled: { label: "Canceled", variant: "secondary" },
  none: { label: "No plan", variant: "outline" },
} as const;

export default function AdminPage() {
  const store = useStore();
  const [q, setQ] = useState("");
  const [plan, setPlan] = useState("");

  if (!store.user?.isAdmin) {
    return (
      <Card>
        <EmptyState title="No access" description="The admin area is only available to operator accounts." />
      </Card>
    );
  }

  const users = store.adminUsers;
  const paying = users.filter((u) => u.plan && u.status === "active" && !u.suspended);
  const revenue = paying.reduce((s, u) => s + (u.plan ? PLAN_LIMITS[u.plan].price : 0), 0);
  const cost = users.reduce((s, u) => s + u.aiCostThisMonth, 0);
  const analyses = users.reduce((s, u) => s + u.analysesThisMonth, 0);
  const margin = revenue > 0 ? ((revenue - cost) / revenue) * 100 : null;
  const rows = users.filter((u) => (!q || `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase())) && (!plan || (u.plan ?? "none") === plan));

  return (
    <>
      <PageHeader title="Admin" description="Users, usage and AI cost for the current month. Demo data." />

      <div className="ui-grid-4">
        <StatCard label="Revenue" icon={<DollarSign />} value={formatMoney(revenue)} note={`${paying.length} paying users`} />
        <StatCard label="AI cost" icon={<Cpu />} value={formatMoney(cost)} note={`${analyses} analyses`} />
        <StatCard label="Gross margin" icon={<Percent />} value={margin === null ? "–" : `${margin.toFixed(1)}%`} />
        <StatCard label="Cost per analysis" icon={<Activity />} value={analyses ? formatMoney(cost / analyses) : "–"} note="Tokens in and out" />
      </div>

      <Card>
        <CardContent className="ui-form-grid">
          <TextField label="Search" placeholder="Name or email…" value={q} onChange={(e) => setQ(e.target.value)} />
          <SelectField label="Plan" value={plan} onChange={(e) => setPlan(e.target.value)}>
            <option value="">All plans</option>
            <option value="standard">Standard</option>
            <option value="pro">Pro</option>
            <option value="ultra">Ultra</option>
            <option value="none">No plan</option>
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
                  <th className="is-num">Analyses</th>
                  <th className="is-num">AI cost</th>
                  <th>
                    <span className="ui-sr">Actions</span>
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
                        <p className="ui-medium">{u.name}</p>
                        <p className="ui-xs ui-muted">{u.email}</p>
                      </td>
                      <td>{u.plan ? PLAN_LIMITS[u.plan].label : "–"}</td>
                      <td>
                        <span style={{ display: "inline-flex", gap: 6 }}>
                          <Badge variant={STATUS[u.status].variant}>{STATUS[u.status].label}</Badge>
                          {u.suspended && <Badge variant="sell">Suspended</Badge>}
                        </span>
                      </td>
                      <td className="ui-num ui-muted">{formatDate(u.createdAt)}</td>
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
                        <button type="button" className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => store.toggleSuspend(u.id)}>
                          {u.suspended ? "Unsuspend" : "Suspend"}
                          <span className="ui-sr"> {u.name}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Demo data" description="Reset the local demo state. Start without a plan to see the paywall flow." />
        <CardFooter>
          <button type="button" className="ui-btn ui-btn--outline" onClick={() => store.resetDemo(false)}>
            Reset without plan
          </button>
          <button type="button" className="ui-btn ui-btn--outline" onClick={() => store.resetDemo(true)}>
            Reset with Pro plan and sample analyses
          </button>
        </CardFooter>
      </Card>
    </>
  );
}
