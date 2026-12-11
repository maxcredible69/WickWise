"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { AnalysisResult } from "@/components/AnalysisResult";

export default function AnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const analysis = store.analyses.find((a) => a.id === id);

  if (!analysis) {
    return (
      <div className="ww-empty">
        <h1 className="headline" style={{ color: "var(--ink)" }}>
          Analysis not found
        </h1>
        <p className="body" style={{ marginTop: "var(--space-3)" }}>
          It may have been removed with your account data.
        </p>
        <Link href="/history" className="ww-button ww-button--secondary label">
          Back to history
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="body-sm" style={{ marginBottom: "var(--space-5)" }}>
        <Link className="ww-link" href="/history">
          History
        </Link>
        <span className="ww-subtle"> / {analysis.pair}</span>
      </p>
      <AnalysisResult analysis={analysis} />
    </>
  );
}
