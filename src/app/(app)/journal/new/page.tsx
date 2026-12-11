"use client";

import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { JournalForm } from "@/components/JournalForm";
import { PageHeader } from "@/components/ui";

export default function NewJournalEntryPage() {
  const store = useStore();
  const router = useRouter();
  return (
    <>
      <PageHeader title="Add trade" description="Log a trade by hand. Update the result once it closes." />
      <JournalForm
        submitLabel="Save trade"
        onSubmit={(d) => {
          store.addJournalEntry(d);
          router.push("/journal");
        }}
        onCancel={() => router.push("/journal")}
      />
    </>
  );
}
