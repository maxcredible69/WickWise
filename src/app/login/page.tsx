"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AuthError, AuthShell, EmailField, GoogleBtn, Or, PasswordField } from "@/components/AuthShell";
import { useStore } from "@/lib/store";
import { Turnstile } from "@/components/Turnstile";

export default function LoginPage() {
  const store = useStore();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter a valid email address.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await store.login(email, password);
      router.push("/dashboard");
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Could not log in." });
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    try {
      await store.signInWithGoogle();
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Could not log in." });
      setBusy(false);
    }
  }

  return (
    <AuthShell
      below={
        <>
          New to Wickwise? <Link href="/signup">Create an account</Link>
        </>
      }
      panel={
        <>
          <div>
            <h2>Log in</h2>
            <p className="wa-panel__sub">Welcome back.</p>
          </div>
          <form onSubmit={submit} noValidate>
            <EmailField value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
            <PasswordField
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              aside={<Link href="/forgot-password">Forgot password?</Link>}
            />
            <Turnstile />
            {errors.form && <AuthError id="login-form-error">{errors.form}</AuthError>}
            <button type="submit" className="wa-btn wa-btn--primary" disabled={busy}>
              Log in
            </button>
          </form>
          <Or />
          <GoogleBtn label="Continue with Google" onClick={google} disabled={busy} />
          <p className="wa-hint">
            By continuing with Google you accept the <Link href="/legal/terms">terms</Link> and the <Link href="/legal/privacy">privacy policy</Link>.
          </p>
        </>
      }
    />
  );
}
