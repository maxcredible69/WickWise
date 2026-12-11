"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { AnalysisResult } from "@/components/AnalysisResult";

export default function AnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const analysis = store.analyses.find((a) => a.id === id);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!analysis) {
    return (
      <section className="wd-panel">
        <h2>Analysis not found</h2>
        <p className="wd-empty">
          It may have been removed with your account data. <Link href="/history">Back to history</Link>
        </p>
      </section>
    );
  }

  return <AnalysisResult analysis={analysis} />;
}
