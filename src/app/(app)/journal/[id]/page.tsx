"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { TradeForm } from "@/components/TradeForm";
import "../../../../styles/trade-form.css";

function EditEntry() {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const created = useSearchParams().get("created") === "1";
  const store = useStore();
  const router = useRouter();
  const [banner, setBanner] = useState(created);
  const entry = store.journal.find((e) => e.id === id);

  // Show the banner once: drop ?created=1 so a reload does not bring it back.
  useEffect(() => {
    if (created) window.history.replaceState(window.history.state, "", pathname);
  }, [created, pathname]);

  if (!entry) {
    return (
      <div className="wk">
        <header className="wd-head">
          <div>
            <h1>Trade not found</h1>
            <p>This trade no longer exists.</p>
          </div>
        </header>
        <div>
          <Link href="/journal" className="wk-btn wk-btn--secondary">
            Back to journal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wk">
      <header className="wd-head">
        <div>
          <h1>Edit trade</h1>
          <p className="wf-sub">
            {entry.analysisId ? (
              <>
                Created from an analysis. <Link href={`/analyze/${entry.analysisId}`}>View analysis</Link>
              </>
            ) : (
              "Logged by hand."
            )}
          </p>
        </div>
      </header>
      {banner && (
        <div className="wf-banner wf-page" role="status">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          <p>
            <strong>Added to your journal.</strong> Update the result once the trade closes.
          </p>
          <button type="button" aria-label="Close" onClick={() => setBanner(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      )}
      <TradeForm key={entry.id} entry={entry} submitLabel="Save changes" onSaved={() => router.push("/journal")} onCancel={() => router.push("/journal")} onDeleted={() => router.push("/journal")} />
    </div>
  );
}

export default function JournalEntryPage() {
  return (
    <Suspense>
      <EditEntry />
    </Suspense>
  );
}
