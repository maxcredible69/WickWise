"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { PublicShell } from "@/components/PublicShell";
import { useStore } from "@/lib/store";

function Verify() {
  const store = useStore();
  const router = useRouter();
  const plan = useSearchParams().get("plan");
  const [resent, setResent] = useState(false);

  return (
    <div className="ww-auth">
      <h1 className="headline">Check your email</h1>
      <p className="body ww-muted">
        We sent a confirmation link to <strong style={{ color: "var(--ink)" }}>{store.user?.email ?? "your inbox"}</strong>. Open it to
        confirm your account, then choose a plan.
      </p>
      <div className="ww-actions-row">
        <button
          type="button"
          className="ww-button ww-button--primary label"
          onClick={() => {
            store.verifyEmail();
            router.push(`/subscribe${plan ? `?plan=${plan}` : ""}`);
          }}
        >
          Simulate confirmation
        </button>
        <button type="button" className="ww-button ww-button--secondary label" onClick={() => setResent(true)} disabled={resent}>
          {resent ? "Email sent again" : "Resend email"}
        </button>
      </div>
      <p className="caption ww-subtle">Demo only. The real link comes from Supabase Auth.</p>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <PublicShell minimal>
      <Suspense>
        <Verify />
      </Suspense>
    </PublicShell>
  );
}
