"use client";

/** Last resort when even the root layout fails. Plain markup, no app styles or providers. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center", maxWidth: 420, padding: 24 }}>
          <h1 style={{ fontSize: 24 }}>Something went wrong</h1>
          <p>The page could not be loaded. Nothing was lost or charged.</p>
          <button type="button" onClick={reset} style={{ height: 44, padding: "0 20px", fontSize: 16, cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
