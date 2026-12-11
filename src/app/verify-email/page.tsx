"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { useStore } from "@/lib/store";

export default function VerifyEmailPage() {
  const store = useStore();
  const router = useRouter();
  const [resent, setResent] = useState(false);

  return (
    <AuthLayout>
      <div className="ww-authpage__head">
        <h1 className="title">Check your email</h1>
        <p className="body">
          We sent a confirmation link to <strong style={{ color: "var(--ink)" }}>{store.user?.email ?? "your inbox"}</strong>.
        </p>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
        <button
          type="button"
          className="ww-button ww-button--primary ww-button--block label"
          onClick={() => {
            store.verifyEmail();
            router.push("/dashboard");
          }}
        >
          Simulate confirmation
        </button>
        <button type="button" className="ww-button ww-button--secondary ww-button--block label" onClick={() => setResent(true)} disabled={resent}>
          {resent ? "Email sent again" : "Resend email"}
        </button>
      </div>
      <p className="caption ww-muted">Demo only. The real link comes from Supabase Auth.</p>
    </AuthLayout>
  );
}
