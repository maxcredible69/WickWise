"use client";

import Link from "next/link";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Wordmark } from "@/components/labels";
import "../styles/auth.css";

function ErrorLine({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p className="wa-error" id={id}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5M12 16h.01" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

export { ErrorLine as AuthError };

/** Example result shown beside the form. Illustrative values only, labelled as such. */
function ExampleResult() {
  const levels: Array<[string, string, string]> = [
    ["Take profit", "1.0912", "var(--wa-buy)"],
    ["Break even", "1.0870", "var(--wa-body)"],
    ["Entry", "1.0842", "var(--wa-blue)"],
    ["Stop loss", "1.0815", "var(--wa-sell)"],
  ];
  return (
    <div className="wa-result" role="img" aria-label="Example result: Buy EURUSD H1, 72 percent confidence, with entry, stop loss, break even and take profit">
      <div className="wa-result__top" aria-hidden="true">
        <div className="wa-result__meta">
          <span>EURUSD · H1</span>
          <span className="wa-result__tag">Example</span>
        </div>
        <div className="wa-result__verdict">
          <svg viewBox="0 0 24 24">
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
          BUY
        </div>
        <div className="wa-result__conf">
          <div className="wa-result__bar">
            <span />
          </div>
          72% confidence
        </div>
      </div>
      <ul className="wa-result__levels" aria-hidden="true">
        {levels.map(([name, value, color]) => (
          <li key={name}>
            <i style={{ background: color }} />
            {name}
            <b>{value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Footer() {
  return (
    <footer className="wa__footer">
      <span>Not financial advice. Trading involves risk of loss.</span>
      <nav aria-label="Legal">
        <Link href="/legal/terms">Terms</Link>
        <Link href="/legal/privacy">Privacy</Link>
      </nav>
    </footer>
  );
}

/** Header and footer of the sign-in pages around free content, no panel: for pages that are plain text (404). */
export function AuthPlain({ children }: { children: ReactNode }) {
  return (
    <div className="wa">
      <header className="wa__header">
        <Link href="/" className="wa__brand" aria-label="Wickwise home">
          <Wordmark height={36} />
        </Link>
      </header>
      <main className="wa__main wa__plain">{children}</main>
      <Footer />
    </div>
  );
}

/** Just the panel, centred on the page: for the short follow-up screens (reset password, confirm email). */
export function AuthCenter({ panel, below }: { panel: ReactNode; below?: ReactNode }) {
  return (
    <div className="wa">
      <header className="wa__header">
        <Link href="/" className="wa__brand" aria-label="Wickwise home">
          <Wordmark height={36} />
        </Link>
      </header>
      <main className="wa__center">
        <div className="wa__side">
          <div className="wa-panel">{panel}</div>
          {below && <p className="wa__switch">{below}</p>}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function AuthShell({ panel, below }: { panel: ReactNode; below: ReactNode }) {
  return (
    <div className="wa">
      <header className="wa__header">
        <Link href="/" className="wa__brand" aria-label="Wickwise home">
          <Wordmark height={36} />
        </Link>
      </header>
      <main className="wa__main">
        <section className="wa__hero" aria-labelledby="wa-hero">
          <h1 id="wa-hero">Read the chart. Skip the doubt.</h1>
          <p className="wa__lead">Upload a chart screenshot and get a clear BUY, SELL or NO TRADE, with levels and the reasons behind it.</p>
          <ExampleResult />
        </section>
        <div className="wa__side">
          <div className="wa-panel">{panel}</div>
          <p className="wa__switch">{below}</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function EmailField({ error, ...rest }: { error?: string | null } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="wa-field">
      <label htmlFor={id}>Email</label>
      <input id={id} className="wa-input" type="email" autoComplete="email" placeholder="you@example.com" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-e` : undefined} {...rest} />
      {error && <ErrorLine id={`${id}-e`}>{error}</ErrorLine>}
    </div>
  );
}

export function PasswordField({
  error,
  hint,
  aside,
  autoComplete,
  placeholder,
  ...rest
}: { error?: string | null; hint?: string; aside?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const described = error ? `${id}-e` : hint ? `${id}-h` : undefined;
  return (
    <div className="wa-field">
      <div className="wa-field__row">
        <label htmlFor={id}>Password</label>
        {aside}
      </div>
      <div className="wa-input-wrap">
        <input id={id} className="wa-input wa-input--pw" type={shown ? "text" : "password"} autoComplete={autoComplete} placeholder={placeholder ?? "Your password"} aria-invalid={error ? true : undefined} aria-describedby={described} {...rest} />
        <button type="button" className="wa-toggle" onClick={() => setShown((s) => !s)} aria-pressed={shown} aria-label={shown ? "Hide password" : "Show password"}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            {shown ? (
              <>
                <path d="M3 3l18 18" />
                <path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.2 9.5 6-.4.8-1.3 2.1-2.7 3.4M6.5 7.6C4.4 9 3 11 2.5 12c1 1.8 4.5 6 9.5 6 1.5 0 2.8-.4 4-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
              </>
            ) : (
              <>
                <path d="M2.5 12C3.5 10.2 7 6 12 6s8.5 4.2 9.5 6c-1 1.8-4.5 6-9.5 6s-8.5-4.2-9.5-6Z" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </button>
      </div>
      {error ? <ErrorLine id={`${id}-e`}>{error}</ErrorLine> : hint ? <p className="wa-hint" id={`${id}-h`}>{hint}</p> : null}
    </div>
  );
}

export function GoogleBtn({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="wa-btn wa-btn--google" onClick={onClick} disabled={disabled}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
        <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
      </svg>
      {label}
    </button>
  );
}

export function Or() {
  return (
    <div className="wa-or" role="separator">
      or
    </div>
  );
}
