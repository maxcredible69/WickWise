import Link from "next/link";

export function Footer() {
  return (
    <footer className="wl-footer">
      <div className="wl-wrap wl-footer__in">
        <nav aria-label="Legal">
          <Link href="/legal/terms">Terms</Link>
          <Link href="/legal/privacy">Privacy</Link>
          <Link href="/legal/risk">Risk disclosure</Link>
          <Link href="/legal/imprint">Imprint</Link>
        </nav>
        <p>© 2026 Wickwise. Not financial advice.</p>
      </div>
    </footer>
  );
}
