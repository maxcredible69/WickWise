import { TESTIMONIALS } from "@/lib/testimonials";

/** Shows real quotes only. Without entries in src/lib/testimonials.ts the whole section is omitted. */
export function Testimonials() {
  if (TESTIMONIALS.length === 0) return null;
  return (
    <section className="wl-sec wl-wrap" aria-labelledby="reviews-h">
      <div className="wl-head">
        <h2 id="reviews-h">What traders say.</h2>
      </div>
      <ul className="wl-quotes">
        {TESTIMONIALS.map((t) => (
          <li key={t.name + t.quote} className="wl-card wl-quote">
            <blockquote>{t.quote}</blockquote>
            <p>
              <b>{t.name}</b>
              {t.detail ? ` · ${t.detail}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
