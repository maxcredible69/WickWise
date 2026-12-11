"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { JournalForm } from "@/components/JournalForm";
import { Dialog } from "@/components/Dialog";
import { Alert, Card, EmptyState, PageHeader } from "@/components/ui";

function EditEntry() {
  const { id } = useParams<{ id: string }>();
  const created = useSearchParams().get("created") === "1";
  const store = useStore();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const entry = store.journal.find((e) => e.id === id);

  if (!entry) {
    return (
      <Card>
        <EmptyState
          title="Trade not found"
          description="This trade no longer exists."
          action={
            <Link href="/journal" className="ui-btn ui-btn--outline">
              Back to journal
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <>
      <PageHeader
        title={`Edit ${entry.pair} trade`}
        description={
          entry.analysisId ? (
            <>
              Created from an{" "}
              <Link className="ui-link" href={`/analyze/${entry.analysisId}`}>
                analysis
              </Link>
              .
            </>
          ) : (
            "Logged by hand."
          )
        }
        actions={
          <button type="button" className="ui-btn ui-btn--outline" onClick={() => setConfirm(true)}>
            <Trash2 /> Delete
          </button>
        }
      />
      {created && (
        <Alert variant="success" title="Added to your journal">
          Update the result once the trade closes.
        </Alert>
      )}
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
      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Delete this trade?">
        <p className="ui-muted">The {entry.pair} trade is removed from your journal and your stats. This cannot be undone.</p>
        <div className="ui-dialog__footer">
          <button type="button" className="ui-btn ui-btn--outline" onClick={() => setConfirm(false)}>
            Cancel
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--destructive"
            onClick={() => {
              store.deleteJournalEntry(entry.id);
              router.push("/journal");
            }}
          >
            Delete trade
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
