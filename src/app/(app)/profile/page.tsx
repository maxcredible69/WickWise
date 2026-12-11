"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Download, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { downloadCsv, journalToCsv } from "@/lib/journal";
import { formatDate } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/types";
import { TextField } from "@/components/Field";
import { Dialog } from "@/components/Dialog";
import { Alert, Badge, Card, CardContent, CardFooter, CardHeader, PageHeader, Progress } from "@/components/ui";

const EMAIL = /^\S+@\S+\.\S+$/;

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

  const sub = store.subscription?.status === "active" ? store.subscription : null;

  function saveProfile(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !EMAIL.test(email)) return;
    store.updateProfile({ name: name.trim(), email });
    setProfileMsg(email !== store.user?.email ? "Saved. Confirm the new email address from your inbox." : "Profile saved.");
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
      <PageHeader title="Profile" description="Account, subscription and your data." />

      <Card>
        <CardHeader
          title="Subscription"
          description={sub ? `Renews ${formatDate(sub.periodEnd)}` : "Chart analysis needs a plan."}
          action={sub ? <Badge variant="buy">{PLAN_LIMITS[sub.plan].label}</Badge> : <Badge variant="secondary">No plan</Badge>}
        />
        <CardContent className="ui-stack-sm">
          {sub ? (
            <>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="ui-muted">Analyses this month</span>
                <span className="ui-num ui-medium">
                  {store.usage.month} of {store.limit}
                </span>
              </div>
              <Progress value={store.usage.month} max={store.limit} label="Analyses used this month" />
            </>
          ) : (
            <p className="ui-muted">Journal and risk calculator work without a plan.</p>
          )}
        </CardContent>
        <CardFooter>
          <Link href="/billing" className={`ui-btn ${sub ? "ui-btn--outline" : ""}`}>
            {sub ? "Manage billing" : "See plans"}
          </Link>
        </CardFooter>
      </Card>

      <form onSubmit={saveProfile} noValidate onChange={() => setProfileMsg(null)}>
        <Card>
          <CardHeader title="Account" description="Your name and login email." />
          <CardContent className="ui-stack">
            {profileMsg && <Alert variant="success" title={profileMsg} />}
            <div className="ui-form-grid">
              <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} error={!name.trim() ? "Enter your name." : null} autoComplete="name" />
              <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={!EMAIL.test(email) ? "Enter a valid email address." : null} autoComplete="email" />
            </div>
          </CardContent>
          <CardFooter>
            <button type="submit" className="ui-btn">
              Save profile
            </button>
          </CardFooter>
        </Card>
      </form>

      <form onSubmit={changePassword} noValidate>
        <Card>
          <CardHeader title="Password" />
          <CardContent className="ui-stack">
            {pwdMsg && <Alert variant="success" title="Password changed" />}
            <div className="ui-form-grid">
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
          </CardContent>
          <CardFooter>
            <button type="submit" className="ui-btn ui-btn--outline">
              Change password
            </button>
          </CardFooter>
        </Card>
      </form>

      <Card>
        <CardHeader title="Your data" description="Charts and journal belong to you. Export any time or delete everything." />
        <CardFooter>
          <button
            type="button"
            className="ui-btn ui-btn--outline"
            disabled={store.journal.length === 0}
            onClick={() => downloadCsv("wickwise-journal.csv", journalToCsv(store.journal))}
          >
            <Download /> Export journal (CSV)
          </button>
          <button type="button" className="ui-btn ui-btn--destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 /> Delete account
          </button>
        </CardFooter>
      </Card>

      <Dialog
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setConfirmText("");
        }}
        title="Delete your account?"
      >
        <p className="ui-muted">This removes your account, all analyses, uploaded charts and your journal. Your subscription is canceled. This cannot be undone.</p>
        <TextField label='Type "delete" to confirm' value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
        <div className="ui-dialog__footer">
          <button type="button" className="ui-btn ui-btn--outline" onClick={() => setDeleteOpen(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--destructive"
            disabled={confirmText.trim().toLowerCase() !== "delete"}
            onClick={() => {
              store.deleteAccount();
              router.push("/");
            }}
          >
            Delete account
          </button>
        </div>
      </Dialog>
    </>
  );
}
