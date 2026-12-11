"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthShell, EmailField, GoogleBtn, Or, PasswordField } from "@/components/AuthShell";
import { useStore } from "@/lib/store";

export default function SignupPage() {
  const store = useStore();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);
  const locked = !accepted || busy;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!accepted) return;
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter a valid email address.";
    if (password.length < 8) next.password = "Use at least 8 characters.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    // The account has no name field; the profile page lets the user set one later.
    await store.signup(email.split("@")[0], email, password);
    router.push("/verify-email");
  }

  // Mocked: stands in for Supabase OAuth with Google.
  async function google() {
    if (!accepted) return;
    setBusy(true);
    await store.signup("Demo Trader", "demo@wickwise.app", "google");
    store.verifyEmail();
    router.push("/dashboard");
  }

  return (
    <AuthShell
      below={
        <>
          Already have an account? <Link href="/login">Log in</Link>
        </>
      }
      panel={
        <>
          <h2>Create your account</h2>
          <form onSubmit={submit} noValidate>
            <EmailField value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
            <PasswordField autoComplete="new-password" placeholder="Create a password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="At least 8 characters." />
            <div className="wa-check">
              <label>
                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} aria-describedby="wa-terms-note" />
                <span>
                  I accept the <Link href="/legal/terms">terms</Link> and have read the <Link href="/legal/risk">risk disclosure</Link>.
                </span>
              </label>
              {!accepted && (
                <p className="wa-hint" id="wa-terms-note">
                  Accept the terms to enable sign up with email or Google.
                </p>
              )}
            </div>
            <button type="submit" className="wa-btn wa-btn--primary" disabled={locked}>
              Create account
            </button>
          </form>
          <Or />
          <GoogleBtn label="Continue with Google" onClick={google} disabled={locked} />
        </>
      }
    />
  );
}
