"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { PublicShell } from "@/components/PublicShell";
import { TextField } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { useStore } from "@/lib/store";

export default function ForgotPasswordPage() {
  const store = useStore();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setBusy(true);
    await store.requestPasswordReset(email);
    setBusy(false);
    setSent(true);
  }

  return (
    <PublicShell minimal>
      <div className="ww-auth">
        <h1 className="headline">Reset your password</h1>
        {sent ? (
          <p className="ww-notice ww-notice--ok body">
            <Icon name="check" /> If an account exists for {email}, a reset link is on its way.
          </p>
        ) : (
          <form onSubmit={submit} noValidate>
            <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
            <button type="submit" className="ww-button ww-button--primary ww-button--lg ww-button--block label" disabled={busy}>
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}
        <p className="body-sm">
          <Link className="ww-link" href="/login">
            Back to log in
          </Link>
        </p>
      </div>
    </PublicShell>
  );
}
