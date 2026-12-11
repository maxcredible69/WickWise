"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/AuthLayout";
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
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    await store.login(email, password);
    router.push("/dashboard");
  }

  return (
    <AuthLayout>
      <div className="ui-auth__head">
        <h1>Log in to your account</h1>
        <p>Enter your email below to log in.</p>
      </div>
      <form onSubmit={submit} noValidate>
        <TextField label="Email" type="email" autoComplete="email" placeholder="m@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          labelAside={
            <Link href="/forgot-password" className="ui-sm ui-muted ui-link">
              Forgot your password?
            </Link>
          }
        />
        <button type="submit" className="ui-btn ui-btn--block" disabled={busy}>
          {busy && <Loader2 className="ui-spin" />}
          Log in
        </button>
      </form>
      <p className="ui-auth__foot">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="ui-link" style={{ color: "var(--ui-fg)" }}>
          Sign up
        </Link>
      </p>
      <p className="ui-xs ui-muted" style={{ textAlign: "center" }}>
        Demo mode: any email and password work.
      </p>
    </AuthLayout>
  );
}
