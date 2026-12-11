"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { ImageUp, X } from "lucide-react";
import { ANALYSIS_MS, useStore, type AnalyzeError } from "@/lib/store";
import { fileToThumbnail } from "@/lib/mock-analysis";
import { TextAreaField } from "@/components/Field";
import { PlanCards } from "@/components/PlanCards";
import { AnalyzingView, ResultSkeleton } from "@/components/AnalyzingView";
import { Alert, Card, CardContent, PageHeader } from "@/components/ui";
import { DAILY_CAP, type Plan } from "@/lib/types";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ["image/png", "image/jpeg", "image/webp"];

const ERRORS: Record<Exclude<AnalyzeError, "no_subscription"> | "file_type" | "file_size" | "read", { title: string; text: string }> = {
  monthly_limit: { title: "Monthly limit reached", text: "You used all analyses for this billing period. Upgrade or wait for the reset." },
  daily_limit: { title: "Daily cap reached", text: `You reached the fair-use cap of ${DAILY_CAP} analyses today. Try again tomorrow.` },
  not_a_chart: { title: "This is not a chart", text: "Upload a screenshot of a candlestick or line chart." },
  file_type: { title: "Unsupported file", text: "Upload a PNG, JPG or WebP image." },
  file_size: { title: "File too large", text: "The image is larger than 10 MB. Crop it or export a smaller screenshot." },
  read: { title: "Could not read the image", text: "Try another file." },
};

type Phase = "idle" | "running" | "paywall";

/** The same result outline as during loading, with the request to choose a plan. Shows no verdict and no values. */
function LockedResult({ image }: { image: string }) {
  return (
    <div className="ui-build">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ui-build__chart" src={image} alt="Your uploaded chart" />
      <div className="ui-build__main">
        <ResultSkeleton shown={5} verdictShown />
        <div>
          <h2 className="title">Choose a subscription to start</h2>
          <p className="body ww-muted" style={{ marginTop: "var(--space-2)" }}>
            Pick a plan below to get the verdict, levels and reasoning for this chart. It runs right after checkout.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AnalyzePage() {
  const store = useStore();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [context, setContext] = useState("");
  const [drag, setDrag] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<keyof typeof ERRORS | null>(null);
  const [checkout, setCheckout] = useState<Plan | null>(null);
  const [pendingRun, setPendingRun] = useState(false);
  const [simulateNonChart, setSimulateNonChart] = useState(false);

  const hasPlan = store.subscription?.status === "active";

  const accept = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setPhase("idle");
    if (!ACCEPT.includes(file.type)) return setError("file_type");
    if (file.size > MAX_BYTES) return setError("file_size");
    try {
      setPreview(await fileToThumbnail(file));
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
    if (!preview) return;
    setError(null);
    setPhase("running");
    try {
      const a = await store.analyze({ imageUrl: preview, context: context.trim(), looksLikeChart: !simulateNonChart });
      router.push(`/analyze/${a.id}`);
    } catch (err) {
      const key = (err as Error).message as AnalyzeError;
      if (key === "no_subscription") return setPhase("paywall");
      setPhase("idle");
      setError(key in ERRORS ? (key as keyof typeof ERRORS) : "read");
    }
  }

  async function choose(plan: Plan) {
    setCheckout(plan);
    await store.choosePlan(plan); // Stripe Checkout in the real app
    setCheckout(null);
    setPendingRun(true);
  }

  // After checkout, rerun with the fresh store once the plan is active.
  useEffect(() => {
    if (pendingRun && hasPlan) {
      setPendingRun(false);
      run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingRun, hasPlan]);

  function reset() {
    setPreview(null);
    setFileName("");
    setPhase("idle");
    setError(null);
  }

  return (
    <div className="ui-stack" style={{ maxWidth: 860, width: "100%", margin: "0 auto", gap: 28 }}>
      <PageHeader
        title={phase === "running" ? "Analyzing your chart" : phase === "paywall" ? "Your chart is uploaded" : "Analyze chart"}
        description={
          phase === "running"
            ? "This takes a few seconds."
            : phase === "paywall"
              ? "Your upload is ready. Choose a plan to get the result."
              : "Upload a screenshot. Wickwise detects the pair and timeframe on its own."
        }
        actions={
          phase === "paywall" && (
            <button type="button" className="ui-btn ui-btn--ghost" onClick={reset}>
              <X /> Use another chart
            </button>
          )
        }
      />

      {phase === "running" && preview && <AnalyzingView image={preview} duration={ANALYSIS_MS} />}

      {phase === "paywall" && preview && (
        <>
          <LockedResult image={preview} />
          <PlanCards onChoose={choose} busy={checkout} />
          <p className="ui-xs ui-muted" style={{ textAlign: "center" }}>
            Billed monthly through Stripe. Cancel any time. Demo mode: no payment is taken.
          </p>
        </>
      )}

      {phase === "idle" && (
        <Card>
          <CardContent className="ui-stack" >
            <div
              className={`ui-dropzone ${drag ? "is-drag" : ""}`}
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
                  <p className="ui-xs ui-muted">{fileName} · click or drop to replace</p>
                </>
              ) : (
                <>
                  <span className="ui-dropzone__icon">
                    <ImageUp />
                  </span>
                  <p className="ui-medium" style={{ marginTop: 4 }}>
                    Drop a chart screenshot here
                  </p>
                  <p className="ui-muted">or click to browse. Paste works too (Cmd+V).</p>
                  <p className="ui-xs ui-muted" style={{ marginTop: 8 }}>
                    PNG, JPG or WebP · up to 10 MB
                  </p>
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

            <TextAreaField
              label="Context (optional)"
              placeholder="e.g. scalping NQ, London session, longs only"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              maxLength={300}
            />

            {error && (
              <Alert variant="destructive" title={ERRORS[error].title}>
                {ERRORS[error].text}
              </Alert>
            )}

            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              <div className="ui-actions">
                <button type="button" className="ui-btn ui-btn--lg" disabled={!preview} onClick={run}>
                  Analyze chart
                </button>
                {preview && (
                  <button type="button" className="ui-btn ui-btn--ghost ui-btn--lg" onClick={reset}>
                    Remove
                  </button>
                )}
              </div>
              <p className="ui-xs ui-muted ui-num">
                {hasPlan ? `${store.usage.month} of ${store.limit} this month · ` : ""}Not financial advice.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {phase === "idle" && (
        <label className="ui-check ui-xs ui-muted" style={{ alignSelf: "center" }}>
          <input type="checkbox" checked={simulateNonChart} onChange={(e) => setSimulateNonChart(e.target.checked)} />
          Demo: treat the next upload as a non-chart image
        </label>
      )}
    </div>
  );
}
