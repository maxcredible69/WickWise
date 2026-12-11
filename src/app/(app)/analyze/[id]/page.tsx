"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { AnalysisResult } from "@/components/AnalysisResult";
import { Card, EmptyState } from "@/components/ui";

export default function AnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const analysis = store.analyses.find((a) => a.id === id);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!analysis) {
    return (
      <Card>
        <EmptyState
          title="Analysis not found"
          description="It may have been removed with your account data."
          action={
            <Link href="/history" className="ui-btn ui-btn--outline">
              Back to history
            </Link>
          }
        />
      </Card>
    );
  }

  return <AnalysisResult analysis={analysis} />;
}
