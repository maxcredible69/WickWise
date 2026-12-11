"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthField, AuthLayout } from "@/components/AuthLayout";
import { useStore } from "@/lib/store";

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
    <AuthLayout>
      <div className="ww-authpage__head">
        <h1 className="title">{sent ? "Check your inbox" : "Reset your password"}</h1>
        <p className="body">{sent ? `If an account exists for ${email}, a reset link is on its way.` : "We email you a link to set a new one."}</p>
      </div>
      {!sent && (
        <form onSubmit={submit} noValidate>
          <AuthField label="Email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          <button type="submit" className="ww-button ww-button--primary ww-button--block label" disabled={busy}>
            Send reset link
          </button>
        </form>
      )}
      <p className="body-sm ww-authpage__foot">
        <Link href="/login">Back to log in</Link>
      </p>
    </AuthLayout>
  );
}
