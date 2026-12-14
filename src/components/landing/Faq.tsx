"use client";

import { useState } from "react";

const FAQ: Array<[string, string]> = [
  ["Is this financial advice?", "No. Wickwise reads a chart and shows a structured view with levels and reasons. It does not know your account, your risk or the next candle. Every decision and every loss is yours."],
  ["How accurate is it?", "It can be wrong. A chart is a picture of the past and no tool knows the next candle. That is why every result comes with an Invalid if condition, and why NO TRADE is a real answer. Wickwise makes no performance promises."],
  ["Which charts and brokers does it work with?", "Any. You upload a screenshot, so it does not matter which platform or broker you use. Wickwise reads the pair and the timeframe from the image."],
  ["Which markets does the position sizing cover?", "Forex (pip value, lots) and futures (tick value, contracts) at launch. The analysis itself reads any chart you upload."],
  ["What happens to my charts?", "Your charts and analyses are saved in your account so you can reopen them in your history. They belong to you. Deleting your account in Profile removes them with all your other data, and your charts are not used to train models."],
  ["What happens when there is no clean setup?", "You get NO TRADE. Wickwise is not forced into a direction, and an unclear chart is an answer too."],
  ["Can I cancel?", "Yes, any time in the billing portal. Plans are billed monthly."],
];

/** Accordion with a smooth height animation (grid rows 0fr to 1fr). */
export function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="faq" className="wl-sec wl-wrap wl-wrap--narrow" aria-labelledby="faq-h">
      <div className="wl-head" data-rv>
        <h2 id="faq-h">Fair questions.</h2>
      </div>
      <div className="wl-faq" data-rv>
        {FAQ.map(([q, a], i) => (
          <div key={q} className={`wl-faq__item ${open === i ? "is-open" : ""}`}>
            <h3>
              <button type="button" id={`faq-b-${i}`} aria-expanded={open === i} aria-controls={`faq-p-${i}`} onClick={() => setOpen(open === i ? null : i)}>
                {q}
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </button>
            </h3>
            <div id={`faq-p-${i}`} role="region" aria-labelledby={`faq-b-${i}`} className="wl-faq__panel">
              <div>
                <p>{a}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
