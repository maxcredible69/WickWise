"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { useStore, type AnalyzeError } from "@/lib/store";
import { fileToThumbnail } from "@/lib/mock-analysis";
import { TextAreaField } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { UsageMeter } from "@/components/UsageMeter";
import { Disclaimer } from "@/components/labels";
import { DAILY_CAP } from "@/lib/types";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ["image/png", "image/jpeg", "image/webp"];

const ERRORS: Record<AnalyzeError | "file_type" | "file_size" | "read", string> = {
  no_subscription: "You need an active plan to analyze charts.",
  monthly_limit: "You have used all analyses for this month. Your limit resets with the next billing period.",
  daily_limit: `You reached the daily fair-use cap of ${DAILY_CAP} analyses. Try again tomorrow.`,
  not_a_chart: "This image does not look like a price chart. Upload a screenshot of a candlestick or line chart.",
  file_type: "Upload a PNG, JPG or WebP image.",
  file_size: "The image is larger than 10 MB. Crop it or export a smaller screenshot.",
  read: "The image could not be read. Try another file.",
};

export default function AnalyzePage() {
  const store = useStore();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [context, setContext] = useState("");
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [simulateNonChart, setSimulateNonChart] = useState(false);

  const accept = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!ACCEPT.includes(file.type)) return setError(ERRORS.file_type);
    if (file.size > MAX_BYTES) return setError(ERRORS.file_size);
    try {
      setPreview(await fileToThumbnail(file));
      setFileName(file.name || "Pasted image");
    } catch {
      setError(ERRORS.read);
    }
  }, []);

  // Paste a screenshot straight from the clipboard.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      if (item) accept(item.getAsFile() ?? undefined);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [accept]);

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    accept(e.dataTransfer.files?.[0]);
  }

  async function run() {
    if (!preview) return;
    setBusy(true);
    setError(null);
    try {
      const a = await store.analyze({ imageUrl: preview, context: context.trim(), looksLikeChart: !simulateNonChart });
      router.push(`/analyze/${a.id}`);
    } catch (err) {
      const key = (err as Error).message as AnalyzeError;
      setError(ERRORS[key] ?? "Something went wrong. Try again in a moment.");
      setBusy(false);
    }
  }

  const blocked = !store.canAnalyze.ok ? store.canAnalyze.reason : null;

  return (
    <>
      <div className="ww-pagehead">
        <div>
          <h1 className="headline">Analyze a chart</h1>
          <p className="body ww-muted">Upload a screenshot. Wickwise detects the pair and timeframe.</p>
        </div>
      </div>

      <div className="ww-analyze-layout ww-section">
        <div className="ww-stack">
          <div
            className={`ww-dropzone ${drag ? "is-drag" : ""}`}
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
            onDrop={onDrop}
          >
            {preview ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="ww-dropzone__preview" src={preview} alt="Chart preview" />
                <p className="body-sm ww-muted">{fileName}. Click or drop to replace.</p>
              </>
            ) : (
              <>
                <Icon name="upload" />
                <p className="body">Drop a chart screenshot here, paste it, or click to choose a file.</p>
                <p className="caption ww-subtle">PNG, JPG or WebP, up to 10 MB.</p>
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
            wide
            label="Context (optional)"
            placeholder="For example: scalping NQ, London session, looking for longs only"
            hint="Trading style, instrument or anything the chart does not show."
            value={context}
            onChange={(e) => setContext(e.target.value)}
            maxLength={300}
          />

          {error && (
            <p className="ww-notice ww-notice--error body-sm" role="alert">
              <Icon name="cross" /> {error}
            </p>
          )}

          {blocked ? (
            <div className="ww-stack">
              <p className="ww-notice ww-notice--caution body-sm">
                <Icon name="warning" /> {ERRORS[blocked]}
              </p>
              {blocked === "no_subscription" && (
                <Link href="/subscribe" className="ww-button ww-button--primary ww-button--lg label">
                  Choose a plan
                </Link>
              )}
            </div>
          ) : busy ? (
            <div className="ww-stack" aria-live="polite">
              <div className="ww-progress-line">
                <span />
              </div>
              <p className="body-sm ww-muted">Reading the chart. This takes a few seconds.</p>
            </div>
          ) : (
            <div className="ww-actions-row">
              <button type="button" className="ww-button ww-button--primary ww-button--lg label" disabled={!preview} onClick={run}>
                Analyze chart
              </button>
              {preview && (
                <button
                  type="button"
                  className="ww-button ww-button--ghost ww-button--lg label"
                  onClick={() => {
                    setPreview(null);
                    setFileName("");
                  }}
                >
                  Remove image
                </button>
              )}
            </div>
          )}

          <label className="caption ww-subtle" style={{ display: "flex", gap: "var(--space-2)", alignItems: "center" }}>
            <input type="checkbox" checked={simulateNonChart} onChange={(e) => setSimulateNonChart(e.target.checked)} />
            Demo: treat the next upload as a non-chart image
          </label>
        </div>

        <aside className="ww-stack">
          <UsageMeter used={store.usage.month} limit={store.limit} resetsAt={store.subscription?.periodEnd} />
          <p className="body-sm ww-muted ww-num">
            {store.usage.today} of {DAILY_CAP} daily fair-use analyses used.
          </p>
          <div>
            <h2 className="label">What you get</h2>
            <ul className="ww-reasons body-sm ww-muted" style={{ marginTop: "var(--space-2)" }}>
              <li>BUY, SELL or NO TRADE with a confidence value</li>
              <li>Entry, stop loss, two take profits and risk-reward</li>
              <li>Key support and resistance zones</li>
              <li>Three to five reasons and the invalidation condition</li>
              {store.subscription?.plan === "ultra" && <li>Deep analysis mode on your Ultra plan</li>}
            </ul>
          </div>
          <Disclaimer />
        </aside>
      </div>
    </>
  );
}
