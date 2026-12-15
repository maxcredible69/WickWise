"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { useStore, type AnalyzeError } from "@/lib/store";
import { fileToThumbnail } from "@/lib/image";
import { PlanCards } from "@/components/PlanCards";
import { AnalysisResult } from "@/components/AnalysisResult";
import "../../../styles/analyze.css";
import { type Analysis, type Plan } from "@/lib/types";

const MAX_BYTES = 4 * 1024 * 1024;
const ACCEPT = ["image/png", "image/jpeg", "image/webp"];

const ERRORS: Record<Exclude<AnalyzeError, "no_subscription"> | "file_type" | "file_size" | "read" | "checkout", { title: string; text: string }> = {
  monthly_limit: { title: "Monthly limit reached", text: "You used all analyses for this billing period. Upgrade or wait for the reset." },
  rate_limited: { title: "One moment", text: "You can run one analysis per minute. Try again in a few seconds." },
  not_a_chart: { title: "Not a chart", text: "This doesn't look like a chart. Upload a screenshot of a price chart. This attempt counted as an analysis." },
  file_type: { title: "Unsupported file", text: "Upload a PNG, JPG or WebP image." },
  file_size: { title: "File too large", text: "The image is larger than 4 MB. Crop it or export a smaller screenshot." },
  ai_unavailable: { title: "The analysis did not run", text: "Something went wrong on our side. Nothing was counted. Try again in a moment." },
  ai_declined: { title: "This chart could not be analyzed", text: "The analysis was declined for this image. Nothing was counted. Try another screenshot." },
  email_not_confirmed: { title: "Confirm your email", text: "Confirm your email address first. Check your inbox for the link." },
  suspended: { title: "Account suspended", text: "Your account cannot run analyses right now. Contact support." },
  read: { title: "Could not read the image", text: "Try another file." },
  checkout: { title: "Checkout did not start", text: "We could not open the checkout. Nothing was charged. Try again." },
};

/** Failures where the same chart can simply be sent again (nothing was counted, or the cooldown passes). */
const RETRYABLE: (keyof typeof ERRORS)[] = ["ai_unavailable", "rate_limited"];

type Phase = "idle" | "running" | "reveal" | "paywall";

const UploadIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 16V4M6 10l6-6 6 6M4 20h16" />
  </svg>
);

/** Shown instead of a result when there is no plan: the uploaded chart, one request, then the plans. Shows no verdict and no values. */
function LockedResult({ image }: { image: string }) {
  return (
    <section className="wd-panel wz-locked">
      <div>
        <h2>Choose a subscription to start</h2>
        <p>Pick a plan below to get the verdict, levels and reasoning for this chart. It runs right after checkout.</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="Your uploaded chart" />
    </section>
  );
}

export default function AnalyzePage() {
  const store = useStore();
  const router = useRouter();
  const [result, setResult] = useState<Analysis | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [context, setContext] = useState("");
  const [drag, setDrag] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<keyof typeof ERRORS | null>(null);
  const [checkout, setCheckout] = useState<Plan | null>(null);
  const [pendingRun, setPendingRun] = useState(false);

  const hasPlan = store.subscription?.status === "active";

  const accept = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setPhase("idle");
    if (!ACCEPT.includes(file.type)) return setError("file_type");
    if (file.size > MAX_BYTES) return setError("file_size");
    try {
      setPreview(await fileToThumbnail(file));
      setFile(file);
      setFileName(file.name || "Pasted image");
    } catch {
      setError("read");
    }
  }, []);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      if (item) accept(item.getAsFile() ?? undefined);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [accept]);

  useEffect(() => {
    if (phase !== "idle") window.scrollTo({ top: 0 });
  }, [phase]);

  async function run() {
    if (!preview || !file) return;
    setError(null);
    setPhase("running");
    try {
      const a = await store.analyze({ file, context: context.trim() });
      setResult(a);
      setPhase("reveal");
    } catch (err) {
      const key = (err as Error).message as AnalyzeError;
      if (key === "no_subscription") return setPhase("paywall");
      setPhase("idle");
      setError(key in ERRORS ? (key as keyof typeof ERRORS) : "read");
    }
  }

  async function choose(plan: Plan) {
    setCheckout(plan);
    try {
      await store.choosePlan(plan, "/analyze"); // Stripe Checkout: the page navigates away and never returns here
    } catch {
      setCheckout(null);
      setError("checkout");
    }
  }

  // After checkout, rerun with the fresh store once the plan is active.
  useEffect(() => {
    if (pendingRun && hasPlan) {
      setPendingRun(false);
      run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingRun, hasPlan]);

  // After the reveal the URL becomes /analyze/[id]. router.replace keeps Next's router and the browser history in sync
  // (a bare history.replaceState left Back on /analyze/[id] with the upload page showing). The saved result renders
  // in its final state, so the swap is not visible.
  function revealed() {
    if (result) router.replace(`/analyze/${result.id}`, { scroll: false });
  }

  function reset() {
    setPreview(null);
    setFile(null);
    setFileName("");
    setPhase("idle");
    setError(null);
  }

  const heading =
    phase === "paywall"
      ? { title: "Your chart is uploaded", text: "Choose a plan to get the result." }
      : { title: "Analyze chart", text: "Upload a screenshot. Wickwise detects the pair and timeframe on its own." };
  const showingResult = (phase === "running" || phase === "reveal") && !!preview;

  return (
    <div className="wz-stack">
      {!showingResult && (
        <header className="wd-head">
          <div>
            <h1>{heading.title}</h1>
            <p>{heading.text}</p>
          </div>
          {phase === "paywall" && (
            <button type="button" className="wz-btn wz-btn--ghost" onClick={reset}>
              Use another chart
            </button>
          )}
        </header>
      )}

      {showingResult && <AnalysisResult analysis={phase === "reveal" ? result : null} imageUrl={preview} reveal onRevealed={revealed} />}

      {phase === "paywall" && preview && (
        <>
          <LockedResult image={preview} />
          <PlanCards onChoose={choose} busy={checkout} />
          <p className="wz-note" style={{ textAlign: "center" }}>
            Billed monthly through Stripe. Cancel any time.
          </p>
        </>
      )}

      {phase === "idle" && (
        <section className="wd-panel wz-stack" aria-label="Upload">
          <div
            className={`wz-drop ${drag ? "is-drag" : ""}`}
            role="button"
            tabIndex={0}
            aria-label="Upload chart screenshot"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), inputRef.current?.click())}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e: DragEvent) => {
              e.preventDefault();
              setDrag(false);
              accept(e.dataTransfer.files?.[0]);
            }}
          >
            {preview ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Chart preview" />
                <p className="wz-drop__small">{fileName} · Click or drop to replace</p>
              </>
            ) : (
              <>
                <span className="wz-drop__icon">{UploadIcon}</span>
                <h2>Drop a chart screenshot here</h2>
                <p>or click to browse. You can also paste with Cmd+V.</p>
                <p className="wz-drop__small">PNG, JPG or WebP, up to 10 MB</p>
              </>
            )}
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT.join(",")}
              hidden
              onChange={(e) => {
                accept(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          <div className="wz-field">
            <label htmlFor="ctx">Context (optional)</label>
            <textarea id="ctx" placeholder="e.g. scalping NQ, London session, longs only" value={context} onChange={(e) => setContext(e.target.value)} maxLength={300} />
          </div>

          {error && (
            <div className="wz-alert" role="alert">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7.5v5M12 16h.01" />
              </svg>
              <span>{ERRORS[error].text}</span>
              {RETRYABLE.includes(error) && preview && (
                <button type="button" className="wz-alert__retry" onClick={run}>
                  Try again
                </button>
              )}
            </div>
          )}

          <div className="wz-actions">
            <div className="wz-actions__left">
              <button type="button" className="wz-btn wz-btn--primary" disabled={!preview} onClick={run}>
                {preview ? "Analyze chart" : "Upload a chart first"}
              </button>
              {preview && (
                <button type="button" className="wz-btn wz-btn--ghost" onClick={reset}>
                  Remove
                </button>
              )}
            </div>
            <p className="wz-note">{hasPlan ? `${store.usage.month} of ${store.limit} this month · ` : ""}Not financial advice.</p>
          </div>
        </section>
      )}
    </div>
  );
}
