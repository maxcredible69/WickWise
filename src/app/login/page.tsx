"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PublicShell } from "@/components/PublicShell";
import { TextField } from "@/components/Field";
import { useStore } from "@/lib/store";

export default function LoginPage() {
  const store = useStore();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter a valid email address.";
    if (password.length < 1) next.password = "Enter your password.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    await store.login(email, password);
    router.push("/dashboard");
  }

  return (
    <PublicShell minimal>
      <div className="ww-auth">
        <div>
          <h1 className="headline">Log in</h1>
          <p className="body ww-muted" style={{ marginTop: "var(--space-2)" }}>
            Demo mode: any email and password work.
          </p>
        </div>
        <form onSubmit={submit} noValidate>
          <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} placeholder="name@example.com" />
          <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
          <button type="submit" className="ww-button ww-button--primary ww-button--lg ww-button--block label" disabled={busy}>
            {busy ? "Logging in…" : "Log in"}
          </button>
        </form>
        <p className="body-sm ww-muted">
          <Link className="ww-link" href="/forgot-password">
            Forgot your password?
          </Link>
        </p>
        <p className="body-sm ww-muted">
          New to Wickwise?{" "}
          <Link className="ww-link" href="/signup">
            Create an account
          </Link>
        </p>
      </div>
    </PublicShell>
  );
}
