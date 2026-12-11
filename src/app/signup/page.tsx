"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { PublicShell } from "@/components/PublicShell";
import { TextField } from "@/components/Field";
import { useStore } from "@/lib/store";

function SignupForm() {
  const store = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const plan = params.get("plan");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "Enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter a valid email address.";
    if (password.length < 8) next.password = "Use at least 8 characters.";
    if (!accepted) next.terms = "Accept the terms and the risk disclosure to continue.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    await store.signup(name.trim(), email, password);
    router.push(`/verify-email${plan ? `?plan=${plan}` : ""}`);
  }

  return (
    <div className="ww-auth">
      <div>
        <h1 className="headline">Create your account</h1>
        <p className="body ww-muted" style={{ marginTop: "var(--space-2)" }}>
          You choose a plan after confirming your email.
        </p>
      </div>
      <form onSubmit={submit} noValidate>
        <TextField label="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} placeholder="name@example.com" />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          hint="At least 8 characters."
        />
        <div className="ww-field" style={{ maxWidth: "none" }}>
          <label className="body-sm" style={{ display: "flex", gap: "var(--space-2)", alignItems: "flex-start" }}>
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} style={{ marginTop: 4 }} />
            <span>
              I accept the{" "}
              <Link className="ww-link" href="/legal/terms">
                terms
              </Link>{" "}
              and have read the{" "}
              <Link className="ww-link" href="/legal/risk">
                risk disclosure
              </Link>
              .
            </span>
          </label>
          {errors.terms && <p className="ww-field__error caption">{errors.terms}</p>}
        </div>
        <button type="submit" className="ww-button ww-button--primary ww-button--lg ww-button--block label" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="body-sm ww-muted">
        Already have an account?{" "}
        <Link className="ww-link" href="/login">
          Log in
        </Link>
      </p>
    </div>
  );
}

export default function SignupPage() {
  return (
    <PublicShell minimal>
      <Suspense>
        <SignupForm />
      </Suspense>
    </PublicShell>
  );
}
