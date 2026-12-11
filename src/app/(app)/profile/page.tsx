"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useStore } from "@/lib/store";
import { downloadCsv, journalToCsv } from "@/lib/journal";
import { formatDate } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/types";
import { TextField } from "@/components/Field";
import { UsageMeter } from "@/components/UsageMeter";
import { Dialog } from "@/components/Dialog";
import { Icon } from "@/components/Icon";

export default function ProfilePage() {
  const store = useStore();
  const router = useRouter();
  const [name, setName] = useState(store.user?.name ?? "");
  const [email, setEmail] = useState(store.user?.email ?? "");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [pwd, setPwd] = useState({ current: "", next: "" });
  const [pwdErr, setPwdErr] = useState<Record<string, string>>({});
  const [pwdMsg, setPwdMsg] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const sub = store.subscription;

  function saveProfile(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
      setProfileMsg(null);
      return;
    }
    store.updateProfile({ name: name.trim(), email });
    setProfileMsg(email !== store.user?.email ? "Saved. Confirm the new email address from your inbox." : "Saved.");
  }

  function changePassword(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!pwd.current) next.current = "Enter your current password.";
    if (pwd.next.length < 8) next.next = "Use at least 8 characters.";
    setPwdErr(next);
    if (Object.keys(next).length) return;
    setPwd({ current: "", next: "" });
    setPwdMsg(true);
  }

  return (
    <>
      <div className="ww-pagehead">
        <div>
          <h1 className="headline">Profile</h1>
          <p className="body ww-muted">Account, subscription and usage.</p>
        </div>
      </div>

      <section className="ww-section">
        <h2 className="title">Subscription</h2>
        <div className="ww-grid-2">
          <div className="ww-stack" style={{ gap: "var(--space-3)" }}>
            {sub ? (
              <>
                <p className="body">
                  <strong>{PLAN_LIMITS[sub.plan].label}</strong> · <span className="ww-num">${PLAN_LIMITS[sub.plan].price}</span> per month
                </p>
                <p className="body-sm ww-muted">
                  {sub.status === "active" && `Active. Renews ${formatDate(sub.periodEnd)}.`}
                  {sub.status === "canceled" && `Canceled. Access ends ${formatDate(sub.periodEnd)}.`}
                  {sub.status === "past_due" && "Payment failed. Update your card in the billing portal."}
                </p>
              </>
            ) : (
              <p className="body ww-muted">No active plan.</p>
            )}
            <div className="ww-actions-row">
              {sub ? (
                <button
                  type="button"
                  className="ww-button ww-button--secondary label"
                  onClick={() => alert("Demo: this opens the Stripe customer portal for plan, invoices and cancellation.")}
                >
                  Manage billing
                </button>
              ) : (
                <Link href="/subscribe" className="ww-button ww-button--primary label">
                  Choose a plan
                </Link>
              )}
              {sub?.status === "active" && (
                <Link href="/subscribe" className="ww-button ww-button--ghost label">
                  Compare plans
                </Link>
              )}
            </div>
          </div>
          {sub && <UsageMeter used={store.usage.month} limit={store.limit} resetsAt={sub.periodEnd} />}
        </div>
      </section>

      <section className="ww-section">
        <h2 className="title">Account</h2>
        <form onSubmit={saveProfile} noValidate className="ww-stack" onChange={() => setProfileMsg(null)}>
          <div className="ww-form-grid">
            <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} error={!name.trim() ? "Enter your name." : null} autoComplete="name" />
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={!/^\S+@\S+\.\S+$/.test(email) ? "Enter a valid email address." : null}
              autoComplete="email"
            />
          </div>
          <div className="ww-actions-row" style={{ alignItems: "center" }}>
            <button type="submit" className="ww-button ww-button--primary label">
              Save profile
            </button>
            {profileMsg && (
              <span className="ww-notice ww-notice--ok body-sm" role="status">
                <Icon name="check" /> {profileMsg}
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="ww-section">
        <h2 className="title">Password</h2>
        <form onSubmit={changePassword} noValidate className="ww-stack">
          <div className="ww-form-grid">
            <TextField
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={pwd.current}
              onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))}
              error={pwdErr.current}
            />
            <TextField
              label="New password"
              type="password"
              autoComplete="new-password"
              value={pwd.next}
              onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))}
              error={pwdErr.next}
              hint="At least 8 characters."
            />
          </div>
          <div className="ww-actions-row" style={{ alignItems: "center" }}>
            <button type="submit" className="ww-button ww-button--secondary label">
              Change password
            </button>
            {pwdMsg && (
              <span className="ww-notice ww-notice--ok body-sm" role="status">
                <Icon name="check" /> Password changed.
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="ww-section">
        <h2 className="title">Your data</h2>
        <p className="body ww-muted" style={{ marginBottom: "var(--space-4)" }}>
          Your charts and journal belong to you. Export the journal at any time, or delete your account with all data.
        </p>
        <div className="ww-actions-row">
          <button
            type="button"
            className="ww-button ww-button--secondary label"
            disabled={store.journal.length === 0}
            onClick={() => downloadCsv("wickwise-journal.csv", journalToCsv(store.journal))}
          >
            Export journal as CSV
          </button>
          <button type="button" className="ww-button ww-button--ghost label" onClick={() => setDeleteOpen(true)}>
            Delete account
          </button>
        </div>
      </section>

      <Dialog
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setConfirmText("");
        }}
        title="Delete your account?"
      >
        <p className="body ww-muted">
          This removes your account, all analyses, uploaded charts and your journal. Your subscription is canceled. This cannot be undone.
        </p>
        <TextField label='Type "delete" to confirm' wide value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
        <div className="ww-actions-row">
          <button
            type="button"
            className="ww-button ww-button--primary label"
            disabled={confirmText.trim().toLowerCase() !== "delete"}
            onClick={() => {
              store.deleteAccount();
              router.push("/");
            }}
          >
            Delete account and data
          </button>
          <button type="button" className="ww-button ww-button--ghost label" onClick={() => setDeleteOpen(false)}>
            Cancel
          </button>
        </div>
      </Dialog>
    </>
  );
}
