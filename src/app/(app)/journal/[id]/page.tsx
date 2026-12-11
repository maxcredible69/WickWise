"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useStore } from "@/lib/store";
import { JournalForm } from "@/components/JournalForm";
import { Dialog } from "@/components/Dialog";
import { Icon } from "@/components/Icon";

function EditEntry() {
  const { id } = useParams<{ id: string }>();
  const created = useSearchParams().get("created") === "1";
  const store = useStore();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const entry = store.journal.find((e) => e.id === id);

  if (!entry) {
    return (
      <div className="ww-empty">
        <p className="body">This trade no longer exists.</p>
        <Link href="/journal" className="ww-button ww-button--secondary label">
          Back to journal
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="body-sm" style={{ marginBottom: "var(--space-5)" }}>
        <Link className="ww-link" href="/journal">
          Journal
        </Link>
        <span className="ww-subtle"> / {entry.pair}</span>
      </p>
      <div className="ww-pagehead">
        <div>
          <h1 className="headline">Edit trade</h1>
          {entry.analysisId && (
            <p className="body ww-muted">
              Created from an{" "}
              <Link className="ww-link" href={`/analyze/${entry.analysisId}`}>
                analysis
              </Link>
              .
            </p>
          )}
        </div>
        <div className="ww-pagehead__actions">
          <button type="button" className="ww-button ww-button--secondary label" onClick={() => setConfirm(true)}>
            Delete trade
          </button>
        </div>
      </div>
      {created && (
        <p className="ww-notice ww-notice--ok body-sm" role="status">
          <Icon name="check" /> Added to your journal. Update the result once the trade closes.
        </p>
      )}
      <section className="ww-section">
        <JournalForm
          key={entry.id}
          initial={entry}
          submitLabel="Save changes"
          onSubmit={(d) => {
            store.updateJournalEntry(entry.id, d);
            router.push("/journal");
          }}
          onCancel={() => router.push("/journal")}
        />
      </section>
      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Delete this trade?">
        <p className="body ww-muted">
          The {entry.pair} trade is removed from your journal and your stats. This cannot be undone.
        </p>
        <div className="ww-actions-row">
          <button
            type="button"
            className="ww-button ww-button--primary label"
            onClick={() => {
              store.deleteJournalEntry(entry.id);
              router.push("/journal");
            }}
          >
            Delete trade
          </button>
          <button type="button" className="ww-button ww-button--ghost label" onClick={() => setConfirm(false)}>
            Keep it
          </button>
        </div>
      </Dialog>
    </>
  );
}

export default function JournalEntryPage() {
  return (
    <Suspense>
      <EditEntry />
    </Suspense>
  );
}
