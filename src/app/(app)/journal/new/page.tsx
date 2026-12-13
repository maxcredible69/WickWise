"use client";

import { useRouter } from "next/navigation";
import { TradeForm } from "@/components/TradeForm";

export default function NewJournalEntryPage() {
  const router = useRouter();
  return (
    <div className="wk">
      <header className="wd-head">
        <div>
          <h1>Add trade</h1>
          <p>Log a trade by hand. Update the result once it closes.</p>
        </div>
      </header>
      <TradeForm submitLabel="Save trade" onSaved={() => router.push("/journal")} onCancel={() => router.push("/journal")} />
    </div>
  );
}
