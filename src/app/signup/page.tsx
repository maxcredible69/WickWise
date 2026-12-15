"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthError, AuthShell, EmailField, GoogleBtn, Or, PasswordField } from "@/components/AuthShell";
import { useStore } from "@/lib/store";
import { Turnstile } from "@/components/Turnstile";

export default function SignupPage() {
  const store = useStore();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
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
    try {
      // The account has no name field; the profile page lets the user set one later.
      const r = await store.signup("", email, password);
      router.push(r.needsConfirmation ? `/verify-email?email=${encodeURIComponent(email)}` : "/dashboard");
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Could not create the account." });
      setBusy(false);
    }
  }

  async function google() {
    if (!accepted) return;
    setBusy(true);
    try {
      await store.signInWithGoogle();
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Could not sign up." });
      setBusy(false);
    }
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
                  I accept the <Link href="/legal/terms">terms</Link> and the <Link href="/legal/privacy">privacy policy</Link>, and have read the <Link href="/legal/risk">risk disclosure</Link>.
                </span>
              </label>
              {!accepted && (
                <p className="wa-hint" id="wa-terms-note">
                  Accept the terms to enable sign up with email or Google.
                </p>
              )}
            </div>
            <Turnstile />
            {errors.form && <AuthError id="signup-form-error">{errors.form}</AuthError>}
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
