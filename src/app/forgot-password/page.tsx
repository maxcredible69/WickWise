"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/AuthLayout";
import { TextField } from "@/components/Field";
import { Alert } from "@/components/ui";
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
      <div className="ui-auth__head">
        <h1>Reset your password</h1>
        <p>We&apos;ll email you a link to set a new one.</p>
      </div>
      {sent ? (
        <Alert variant="success" title="Check your inbox">
          If an account exists for {email}, a reset link is on its way.
        </Alert>
      ) : (
        <form onSubmit={submit} noValidate>
          <TextField label="Email" type="email" autoComplete="email" placeholder="m@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          <button type="submit" className="ui-btn ui-btn--block" disabled={busy}>
            {busy && <Loader2 className="ui-spin" />}
            Send reset link
          </button>
        </form>
      )}
      <p className="ui-auth__foot">
        <Link href="/login" className="ui-link" style={{ color: "var(--ui-fg)" }}>
          Back to log in
        </Link>
      </p>
    </AuthLayout>
  );
}
