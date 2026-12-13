import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./labels";

export function PublicShell({ children, minimal = false }: { children: ReactNode; minimal?: boolean }) {
  return (
    <>
      <a href="#main" className="ww-skip ww-button ww-button--primary label">
        Skip to content
      </a>
      <header className="ww-pubheader">
        <div className="ww-container ww-pubheader__inner">
          <Link href="/" className="ww-wordmark-link" aria-label="Wickwise home">
            <Wordmark height={36} />
          </Link>
          <nav className="ww-pubheader__nav" aria-label="Account">
            <ThemeToggle />
            {!minimal && (
              <>
                <Link href="/login" className="ww-button ww-button--ghost ww-button--sm label">
                  Log in
                </Link>
                <Link href="/signup" className="ww-button ww-button--primary ww-button--sm label">
                  Get started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="main" className="ww-container">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="ww-footer">
      <div className="ww-container ww-footer__inner">
        <p className="caption ww-muted">© {new Date().getFullYear()} Wickwise. Not financial advice.</p>
        <nav className="ww-footer__links caption" aria-label="Legal">
          <Link href="/legal/terms">Terms</Link>
          <Link href="/legal/privacy">Privacy</Link>
          <Link href="/legal/risk">Risk disclosure</Link>
          <Link href="/legal/imprint">Imprint</Link>
        </nav>
      </div>
    </footer>
  );
}
