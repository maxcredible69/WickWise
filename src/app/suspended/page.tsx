import { AuthCenter } from "@/components/AuthShell";

export const metadata = { title: "Account suspended", robots: { index: false } };

/** Where the middleware sends a suspended user after ending their session. Needs no sign-in. */
export default function SuspendedPage() {
  return (
    <AuthCenter
      panel={
        <div>
          <h2>Account suspended</h2>
          <p className="wa-panel__sub">Your account cannot be used right now. If you think this is a mistake, contact support.</p>
        </div>
      }
    />
  );
}
