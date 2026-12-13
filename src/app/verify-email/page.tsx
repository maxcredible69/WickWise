"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthCenter } from "@/components/AuthShell";
import { useStore } from "@/lib/store";

export default function VerifyEmailPage() {
  const store = useStore();
  const router = useRouter();
  const [resent, setResent] = useState(false);

  return (
    <AuthCenter
      panel={
        <>
          <div>
            <h2>Check your email</h2>
            <p className="wa-panel__sub">
              We sent a confirmation link to <strong>{store.user?.email ?? "your inbox"}</strong>.
            </p>
          </div>
          <div className="wa-actions">
            <button
              type="button"
              className="wa-btn wa-btn--primary"
              onClick={() => {
                store.verifyEmail();
                router.push("/dashboard");
              }}
            >
              Simulate confirmation
            </button>
            <button type="button" className="wa-btn wa-btn--secondary" onClick={() => setResent(true)} disabled={resent}>
              {resent ? "Email sent again" : "Resend email"}
            </button>
          </div>
          <p className="wa-hint">Demo only. The real link comes from Supabase Auth.</p>
        </>
      }
    />
  );
}
