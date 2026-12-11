"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { AuthLayout } from "@/components/AuthLayout";
import { useStore } from "@/lib/store";

export default function VerifyEmailPage() {
  const store = useStore();
  const router = useRouter();
  const [resent, setResent] = useState(false);

  return (
    <AuthLayout>
      <div className="ui-auth__head" style={{ alignItems: "center" }}>
        <span className="ui-dropzone__icon">
          <MailCheck />
        </span>
        <h1>Check your email</h1>
        <p>
          We sent a confirmation link to <strong style={{ color: "var(--ui-fg)" }}>{store.user?.email ?? "your inbox"}</strong>.
        </p>
      </div>
      <div className="ui-stack-sm">
        <button
          type="button"
          className="ui-btn ui-btn--block"
          onClick={() => {
            store.verifyEmail();
            router.push("/dashboard");
          }}
        >
          Simulate confirmation
        </button>
        <button type="button" className="ui-btn ui-btn--outline ui-btn--block" onClick={() => setResent(true)} disabled={resent}>
          {resent ? "Email sent again" : "Resend email"}
        </button>
      </div>
      <p className="ui-xs ui-muted" style={{ textAlign: "center" }}>
        Demo only. The real link comes from Supabase Auth.
      </p>
    </AuthLayout>
  );
}
