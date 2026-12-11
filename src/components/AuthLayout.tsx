import Link from "next/link";
import type { ReactNode } from "react";
import { AuthChart } from "./AuthChart";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./labels";

/** Split screen: calm brand side on the left, the form on the right. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="ww-authpage">
      <aside className="ww-authpage__brand">
        <Link href="/" className="ww-wordmark-link" aria-label="Wickwise home">
          <Wordmark size={24} />
        </Link>
        <div className="ww-authpage__pitch">
          <h2 className="ww-authpage__headline">Read the chart.</h2>
          <p className="body ww-muted">Upload a screenshot. Get a clear call with the numbers and reasons behind it.</p>
        </div>
        <AuthChart />
        <dl className="ww-authpage__facts">
          <div>
            <dt className="label">Verdict</dt>
            <dd className="body-sm ww-muted">Buy, Sell or No trade, with confidence.</dd>
          </div>
          <div>
            <dt className="label">Levels</dt>
            <dd className="body-sm ww-muted">Entry, stop loss, two take profits, risk-reward.</dd>
          </div>
          <div>
            <dt className="label">Reasons</dt>
            <dd className="body-sm ww-muted">Short points and what would invalidate it.</dd>
          </div>
        </dl>
      </aside>
      <main className="ww-authpage__main">
        <div className="ww-authpage__top">
          <Link href="/" className="ww-wordmark-link ww-authpage__mobilebrand" aria-label="Wickwise home">
            <Wordmark size={22} />
          </Link>
          <ThemeToggle />
        </div>
        <div className="ww-authpage__body">
          <div className="ww-authpage__inner">{children}</div>
        </div>
        <p className="caption ww-muted ww-authpage__legal">
          <Link href="/legal/terms">Terms</Link> · <Link href="/legal/privacy">Privacy</Link> · Not financial advice.
        </p>
      </main>
    </div>
  );
}

export function GoogleButton({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="ww-button ww-button--secondary ww-button--block label" onClick={onClick} disabled={disabled}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
        <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
      </svg>
      {label}
    </button>
  );
}

export function OrDivider() {
  return (
    <div className="ww-authpage__or caption ww-muted" role="separator">
      <span>or</span>
    </div>
  );
}

export function AuthField({
  label,
  hint,
  error,
  aside,
  ...rest
}: { label: string; hint?: string; error?: string | null; aside?: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = rest.id ?? `f-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div className="ww-field">
      <div className="ww-authpage__labelrow">
        <label className="label" htmlFor={id}>
          {label}
        </label>
        {aside}
      </div>
      <input id={id} className="ww-input" aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${id}-msg` : undefined} {...rest} />
      {error ? (
        <p className="ww-field__error caption" id={`${id}-msg`}>
          <svg className="ww-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
          {error}
        </p>
      ) : hint ? (
        <p className="ww-field__hint caption" id={`${id}-msg`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
