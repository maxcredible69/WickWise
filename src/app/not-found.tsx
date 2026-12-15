import Link from "next/link";
import { AuthPlain } from "@/components/AuthShell";

/** Any address that does not exist. Also what a non-admin sees for /admin (the area does not confirm that it exists). */
export default function NotFound() {
  return (
    <AuthPlain>
      <p className="wa-404__code" aria-hidden="true">
        404
      </p>
      <h1 className="wa-404__title">No trade here.</h1>
      <p className="wa-404__text">This page does not exist, or you do not have access to it. Check the address, or head back to where the charts are.</p>
      <p className="wa-404__links">
        <Link href="/dashboard" className="wa-404__primary">
          Go to dashboard
        </Link>
        <Link href="/">Back to home</Link>
      </p>
    </AuthPlain>
  );
}
