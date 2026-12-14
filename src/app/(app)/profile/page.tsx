"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { downloadCsv, journalToCsv } from "@/lib/journal";
import { formatDate } from "@/lib/format";
import { PLAN_LIMITS } from "@/lib/types";
import { useToast } from "@/components/Toast";
import { useUnsavedGuard } from "@/lib/use-unsaved";
import "../../../styles/calculator.css";
import "../../../styles/settings.css";
import "../../../styles/profile.css";

const EMAIL = /^\S+@\S+\.\S+$/;
const ALERT = "M12 8v5M12 16.5h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z";
const EYE = "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z";
const EYE_OFF = "M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.9 5.2A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.2 6.2C3.6 8 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4-.9";

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string | null; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="wk-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p className="wk-error" id={`${id}-msg`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={ALERT} />
          </svg>
          {error}
        </p>
      ) : hint ? (
        <p className="wk-hint" id={`${id}-msg`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete, invalid, describedBy }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string; invalid?: boolean; describedBy?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="wp-pw">
      <input id={id} className="wk-input" type={show ? "text" : "password"} autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={invalid ? true : undefined} aria-describedby={describedBy} />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={show ? EYE_OFF : EYE} />
        </svg>
      </button>
    </div>
  );
}

function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function DeleteModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && ref.current) {
        const items = Array.from(ref.current.querySelectorAll<HTMLElement>("button:not([disabled]), input"));
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus());
        else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus());
      }
    };
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      root.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="wp-modal-wrap">
      <div className="wp-scrim" onClick={onClose} />
      <div ref={ref} className="wp-modal wd-panel" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`}>
        <h2 id={`${id}-t`}>Delete your account?</h2>
        <p>Your subscription is canceled immediately. All analyses, uploaded charts and your journal are deleted permanently. This cannot be undone.</p>
        <Field id={id} label='Type "DELETE" to confirm'>
          <input ref={input} id={id} className="wk-input" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        <div className="wp-modal__actions">
          <button type="button" className="wk-btn wk-btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wp-danger"
            disabled={text.trim() !== "DELETE" || busy}
            onClick={() => {
              setBusy(true);
              onConfirm();
            }}
          >
            Delete account
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const store = useStore();
  const router = useRouter();
  const toast = useToast();
  const user = store.user;
  const ids = { name: useId(), email: useId(), cur: useId(), next: useId() };

  // A name equal to the email prefix was only a placeholder from signup: show an empty field instead.
  const savedName = user && user.name !== user.email.split("@")[0] ? user.name : "";
  const [name, setName] = useState(savedName);
  const [email, setEmail] = useState(user?.pendingEmail ?? user?.email ?? "");
  const [pwd, setPwd] = useState({ current: "", next: "" });
  const [pwdErr, setPwdErr] = useState<string | null>(null);
  const [pwdBusy, setPwdBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const sub = store.subscription?.status === "active" ? store.subscription : null;
  const emailOk = EMAIL.test(email);
  const profileDirty = name.trim() !== savedName || email.trim() !== (user?.pendingEmail ?? user?.email ?? "");
  const pwdValid = pwd.current.length >= 8 && pwd.next.length >= 8;
  useUnsavedGuard(profileDirty || !!pwd.current || !!pwd.next);

  async function saveProfile() {
    if (!emailOk || !profileDirty) return;
    const emailChanged = email.trim() !== (user?.pendingEmail ?? user?.email);
    await store.updateProfile({ name: name.trim(), email: email.trim() });
    toast(emailChanged && email.trim() !== user?.email ? "Profile saved. Check your inbox to confirm the new email." : "Profile saved");
  }

  async function changePassword() {
    if (!pwdValid || pwdBusy) return;
    setPwdBusy(true);
    setPwdErr(null);
    const r = await store.changePassword(pwd.current, pwd.next);
    setPwdBusy(false);
    if (!r.ok) return setPwdErr("That is not your current password.");
    setPwd({ current: "", next: "" });
    toast("Password changed");
  }

  function exportAll() {
    const data = { exportedAt: new Date().toISOString(), account: { email: user?.email, name: savedName || null }, journal: store.journal, analyses: store.analyses };
    download(`wickwise-export-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), "application/json");
    toast("Export downloaded");
  }

  if (!user) return null;

  return (
    <div className="ws">
      <header className="wd-head">
        <div>
          <h1>Profile</h1>
          <p>Account, subscription and your data.</p>
        </div>
      </header>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          saveProfile();
        }}
      >
        <section className="wd-panel ws-card" aria-labelledby="wp-account">
          <h2 id="wp-account">Account</h2>
          <p className="ws-sub">Your name and login email.</p>
          <div className="ws-grid">
            <Field id={ids.name} label="Name">
              <input id={ids.name} className="wk-input" placeholder="Your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field
              id={ids.email}
              label="Email"
              error={email && !emailOk ? "Enter a valid email address." : null}
              hint={user.pendingEmail ? `Check your inbox to confirm ${user.pendingEmail}. Until then you sign in with ${user.email}.` : email.trim() !== user.email && emailOk ? "Check your inbox to confirm." : undefined}
            >
              <input id={ids.email} className="wk-input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={email && !emailOk ? true : undefined} />
            </Field>
          </div>
          <div className="wp-actions wp-actions--split">
            <button type="submit" className="wk-btn wk-btn--primary" disabled={!profileDirty || !emailOk}>
              Save profile
            </button>
            <button
              type="button"
              className="wk-btn wk-btn--secondary"
              onClick={() => {
                store.logout();
                router.push("/");
              }}
            >
              Sign out
            </button>
          </div>
        </section>
      </form>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          changePassword();
        }}
      >
        <section className="wd-panel ws-card" aria-labelledby="wp-password">
          <h2 id="wp-password">Password</h2>
          <p className="ws-sub">Use at least 8 characters.</p>
          <div className="ws-grid">
            <Field id={ids.cur} label="Current password" error={pwdErr}>
              <PasswordInput
                id={ids.cur}
                value={pwd.current}
                onChange={(v) => {
                  setPwdErr(null);
                  setPwd((p) => ({ ...p, current: v }));
                }}
                autoComplete="current-password"
                invalid={!!pwdErr}
                describedBy={pwdErr ? `${ids.cur}-msg` : undefined}
              />
            </Field>
            <Field id={ids.next} label="New password">
              <PasswordInput id={ids.next} value={pwd.next} onChange={(v) => setPwd((p) => ({ ...p, next: v }))} autoComplete="new-password" />
            </Field>
          </div>
          <div className="wp-actions">
            <button type="submit" className="wk-btn wk-btn--secondary" disabled={!pwdValid || pwdBusy}>
              {pwdBusy ? "Changing" : "Change password"}
            </button>
          </div>
        </section>
      </form>

      <section className="wd-panel ws-card wp-sub" aria-labelledby="wp-plan">
        <h2 id="wp-plan" className="ui-sr">
          Subscription
        </h2>
        <p>
          {sub ? (
            <>
              <b>{PLAN_LIMITS[sub.plan].label}</b> · Renews {formatDate(sub.periodEnd)}
            </>
          ) : (
            <>
              <b>No plan</b> · Chart analysis needs a plan
            </>
          )}
        </p>
        <Link href="/billing" className="wp-link">
          {sub ? "Manage plan" : "Choose a plan"}
        </Link>
      </section>

      <section className="wd-panel ws-card" aria-labelledby="wp-data">
        <h2 id="wp-data">Your data</h2>
        <p className="ws-sub">Charts and journal belong to you. Export them any time.</p>
        <div className="wp-actions">
          <button type="button" className="wk-btn wk-btn--secondary" disabled={store.journal.length === 0} onClick={() => downloadCsv("wickwise-journal.csv", journalToCsv(store.journal))}>
            Export journal (CSV)
          </button>
          <button type="button" className="wk-btn wk-btn--secondary" onClick={exportAll}>
            Export all my data
          </button>
        </div>
      </section>

      <section className="wd-panel ws-card wp-danger-card" aria-labelledby="wp-danger">
        <h2 id="wp-danger">Danger zone</h2>
        <p className="ws-sub">Deleting your account cancels your subscription and removes all your data. This cannot be undone.</p>
        <div className="wp-actions">
          <button type="button" className="wp-outline-danger" onClick={() => setDeleteOpen(true)}>
            Delete account
          </button>
        </div>
      </section>

      {deleteOpen && (
        <DeleteModal
          onClose={() => setDeleteOpen(false)}
          onConfirm={async () => {
            try {
              await store.deleteAccount();
              window.location.assign("/"); // a full page load: no race with the sign-in guard that fires once the session is gone
            } catch {
              toast("Could not delete the account. Try again.", "error");
            }
          }}
        />
      )}
    </div>
  );
}
