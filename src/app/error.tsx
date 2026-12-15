"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AuthCenter } from "@/components/AuthShell";

/** A page crashed while rendering. Shows a calm message instead of a blank screen and offers a retry. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <AuthCenter
      panel={
        <>
          <div>
            <h2>Something went wrong</h2>
            <p className="wa-panel__sub">This page could not be shown. Nothing was lost or charged. Try again, and if it keeps happening, contact support.</p>
          </div>
          <div className="wa-actions">
            <button type="button" className="wa-btn wa-btn--secondary" onClick={reset}>
              Try again
            </button>
          </div>
        </>
      }
      below={<Link href="/">Back to Wickwise</Link>}
    />
  );
}
