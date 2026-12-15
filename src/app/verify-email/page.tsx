"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AuthCenter, AuthError } from "@/components/AuthShell";
import { useStore } from "@/lib/store";
import { Turnstile } from "@/components/Turnstile";

function VerifyEmail() {
  const store = useStore();
  const email = useSearchParams().get("email") ?? "";
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function resend() {
    if (!email) return;
    setState("busy");
    setError(null);
    try {
      await store.resendConfirmation(email);
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the email.");
      setState("idle");
    }
  }

  return (
    <AuthCenter
      below={
        <>
          Already confirmed? <Link href="/login">Log in</Link>
        </>
      }
      panel={
        <>
          <div>
            <h2>Check your email</h2>
            <p className="wa-panel__sub">
              We sent a confirmation link to <strong>{email || "your inbox"}</strong>. Open it to finish creating your account.
            </p>
          </div>
          {error && <AuthError id="verify-error">{error}</AuthError>}
          {email && (
            <div className="wa-actions">
              <Turnstile />
              <button type="button" className="wa-btn wa-btn--secondary" onClick={resend} disabled={state !== "idle"}>
                {state === "sent" ? "Email sent again" : "Resend email"}
              </button>
            </div>
          )}
        </>
      }
    />
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}
