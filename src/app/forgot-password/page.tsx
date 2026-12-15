"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthCenter, EmailField } from "@/components/AuthShell";
import { useStore } from "@/lib/store";
import { Turnstile } from "@/components/Turnstile";

export default function ForgotPasswordPage() {
  const store = useStore();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
    setError(null);
    setBusy(true);
    await store.requestPasswordReset(email);
    setBusy(false);
    setSent(true);
  }

  return (
    <AuthCenter
      below={
        <>
          Remembered it? <Link href="/login">Back to log in</Link>
        </>
      }
      panel={
        <>
          <div>
            <h2>{sent ? "Check your inbox" : "Reset your password"}</h2>
            <p className="wa-panel__sub" role={sent ? "status" : undefined}>
              {sent ? `If an account exists for ${email}, a reset link is on its way.` : "We email you a link to set a new one."}
            </p>
          </div>
          {!sent && (
            <form onSubmit={submit} noValidate>
              <EmailField value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
              <Turnstile />
              <button type="submit" className="wa-btn wa-btn--primary" disabled={busy}>
                Send reset link
              </button>
            </form>
          )}
        </>
      }
    />
  );
}
