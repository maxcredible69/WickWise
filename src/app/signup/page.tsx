"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/AuthLayout";
import { TextField } from "@/components/Field";
import { useStore } from "@/lib/store";

export default function SignupPage() {
  const store = useStore();
  const router = useRouter();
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
    router.push("/verify-email");
  }

  return (
    <AuthLayout>
      <div className="ui-auth__head">
        <h1>Create an account</h1>
        <p>Look around for free. Pick a plan when you analyze your first chart.</p>
      </div>
      <form onSubmit={submit} noValidate>
        <TextField label="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
        <TextField label="Email" type="email" autoComplete="email" placeholder="m@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <TextField label="Password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="At least 8 characters." />
        <div className="ui-field">
          <label className="ui-check ui-sm">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
            <span className="ui-muted">
              I accept the{" "}
              <Link className="ui-link" href="/legal/terms">
                terms
              </Link>{" "}
              and have read the{" "}
              <Link className="ui-link" href="/legal/risk">
                risk disclosure
              </Link>
              .
            </span>
          </label>
          {errors.terms && <p className="ui-error">{errors.terms}</p>}
        </div>
        <button type="submit" className="ui-btn ui-btn--block" disabled={busy}>
          {busy && <Loader2 className="ui-spin" />}
          Create account
        </button>
      </form>
      <p className="ui-auth__foot">
        Already have an account?{" "}
        <Link href="/login" className="ui-link" style={{ color: "var(--ui-fg)" }}>
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
