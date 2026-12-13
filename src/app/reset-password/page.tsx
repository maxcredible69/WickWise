"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthCenter, PasswordField } from "@/components/AuthShell";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters.");
    setError(null);
    setBusy(true);
    const { error: err } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (err) return setError("This link has expired. Request a new one on the log in page.");
    router.push("/dashboard");
  }

  return (
    <AuthCenter
      panel={
        <>
          <div>
            <h2>Set a new password</h2>
            <p className="wa-panel__sub">Choose a password with at least 8 characters.</p>
          </div>
          <form onSubmit={submit} noValidate>
            <PasswordField autoComplete="new-password" placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} error={error} hint="At least 8 characters." />
            <button type="submit" className="wa-btn wa-btn--primary" disabled={busy}>
              Save password
            </button>
          </form>
        </>
      }
    />
  );
}
