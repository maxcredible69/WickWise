"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import "../../../styles/calculator.css";
import "../../../styles/settings.css";

type Step = "loading" | "off" | "enrolling" | "verify" | "on";

/** Only paths on this site, never an address someone put in the link. */
function safeNext(value: string | null): string | null {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : null;
}

function Security() {
  const supabase = createClient();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const codeId = useId();
  const [step, setStep] = useState<Step>("loading");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const verified = factors?.totp?.[0] ?? null; // `totp` holds verified factors only
    if (!verified) return setStep("off");
    setFactorId(verified.id);
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    setStep(aal?.currentLevel === "aal2" ? "on" : "verify");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function startEnroll() {
    setBusy(true);
    setError(null);
    // Drop half-finished set-ups from an earlier try, they would block a new one.
    const { data: all } = await supabase.auth.mfa.listFactors();
    for (const f of all?.all ?? []) if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    const { data, error: err } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Authenticator ${Date.now()}` });
    setBusy(false);
    if (err || !data) return setError("Could not start the set-up. Try again.");
    setFactorId(data.id);
    setQr(data.totp.qr_code);
    setSecret(data.totp.secret);
    setStep("enrolling");
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setBusy(false);
    if (err) return setError("That code did not work. Check the code in your app and try again.");
    setCode("");
    if (next) return router.replace(next);
    await load();
    router.refresh();
  }

  async function remove() {
    if (!factorId) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.mfa.unenroll({ factorId });
    setBusy(false);
    if (err) return setError("Could not turn it off. Try again.");
    setFactorId(null);
    setStep("off");
  }

  return (
    <div className="wz-stack">
      <header className="wd-head">
        <div>
          <h1>Two-factor authentication</h1>
          <p>Protects your account with a code from an authenticator app, on top of your password.</p>
        </div>
      </header>

      <section className="wd-panel ws-card" aria-labelledby="sec-totp">
        <h2 id="sec-totp">Authenticator app</h2>

        {step === "loading" && <p className="wk-hint">Loading…</p>}

        {step === "off" && (
          <div className="wk-field">
            <p className="wk-hint">Not set up. Use an app such as 1Password, Authy or Google Authenticator.</p>
            <div>
              <button type="button" className="wk-btn wk-btn--primary" onClick={startEnroll} disabled={busy}>
                Set up
              </button>
            </div>
          </div>
        )}

        {(step === "enrolling" || step === "verify") && (
          <form onSubmit={submitCode} className="wk-field">
            {step === "enrolling" && qr && (
              <>
                <p className="wk-hint">Scan this code with your authenticator app, then enter the 6-digit code it shows.</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt="QR code for your authenticator app" width={176} height={176} />
                {secret && (
                  <p className="wk-hint">
                    Cannot scan? Enter this key by hand: <strong>{secret}</strong>
                  </p>
                )}
              </>
            )}
            {step === "verify" && <p className="wk-hint">Enter the 6-digit code from your authenticator app to finish signing in.</p>}
            <label htmlFor={codeId}>Code</label>
            <input id={codeId} className="wk-input" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            <div>
              <button type="submit" className="wk-btn wk-btn--primary" disabled={busy || code.length !== 6}>
                {step === "enrolling" ? "Turn on" : "Verify"}
              </button>
            </div>
          </form>
        )}

        {step === "on" && (
          <div className="wk-field">
            <p className="wk-hint">On. This session passed the second factor.</p>
            <div>
              <button type="button" className="wk-btn wk-btn--secondary" onClick={remove} disabled={busy}>
                Turn off
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="wk-error" role="alert">
            {error}
          </p>
        )}
      </section>

      {next && step === "on" && (
        <p>
          <Link href={next}>Continue</Link>
        </p>
      )}
    </div>
  );
}

export default function SecurityPage() {
  return (
    <Suspense>
      <Security />
    </Suspense>
  );
}
