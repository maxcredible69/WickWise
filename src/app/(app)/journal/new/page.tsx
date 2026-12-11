"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { JournalForm } from "@/components/JournalForm";

export default function NewJournalEntryPage() {
  const store = useStore();
  const router = useRouter();
  return (
    <>
      <p className="body-sm" style={{ marginBottom: "var(--space-5)" }}>
        <Link className="ww-link" href="/journal">
          Journal
        </Link>
        <span className="ww-subtle"> / New trade</span>
      </p>
      <div className="ww-pagehead">
        <h1 className="headline">Add trade</h1>
      </div>
      <section className="ww-section">
        <JournalForm
          submitLabel="Save trade"
          onSubmit={(d) => {
            store.addJournalEntry(d);
            router.push("/journal");
          }}
          onCancel={() => router.push("/journal")}
        />
      </section>
    </>
  );
}
