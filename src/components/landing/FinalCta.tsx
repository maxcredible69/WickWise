import Link from "next/link";

export function FinalCta() {
  return (
    <section className="wl-sec wl-wrap" aria-labelledby="cta-h">
      <div className="wl-final" data-rv>
        <h2 id="cta-h">Your next trade deserves a second look.</h2>
        <Link href="/signup" className="wl-pill wl-pill--lg">
          Get started
        </Link>
        <p className="wl-fine">Not financial advice. Trading involves risk of loss.</p>
      </div>
    </section>
  );
}
