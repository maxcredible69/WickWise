import type { ReactNode } from "react";

// Example data, illustrative only (a footnote on the page says so).

/** A calm app window: title bar and body. Decorative, so it is hidden from assistive tech and described by its label. */
export function AppWindow({ title, label, children }: { title: string; label: string; children: ReactNode }) {
  return (
    <div className="wl-win" role="img" aria-label={label}>
      <div className="wl-win__bar" aria-hidden="true">
        <span className="wl-win__dots">
          <i />
          <i />
          <i />
        </span>
        <span>{title}</span>
      </div>
      <div className="wl-win__body" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

const UP = "M12 19V5M5 12l7-7 7 7";
const DOWN = "M12 5v14M5 12l7 7 7-7";
const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** Step 1: the upload screen. */
export function UploadWindow() {
  return (
    <AppWindow title="Analyze chart" label="The upload screen: a chart screenshot named EURUSD-1H.png is ready to be analyzed.">
      <div className="wl-up">
        <div className="wl-up__drop">
          <svg viewBox="0 0 24 24">
            <path d="M12 16V4m0 0L7 9m5-5l5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
          </svg>
          <b>Drop a chart screenshot</b>
          <span>PNG, JPG or WebP</span>
        </div>
        <div className="wl-up__file">
          <span>EURUSD-1H.png</span>
          <em>412 KB</em>
        </div>
        <span className="wl-btn wl-btn--primary wl-btn--block">Analyze chart</span>
      </div>
    </AppWindow>
  );
}

/** Step 2: the result with its levels and the reasons. */
export function CallWindow() {
  return (
    <AppWindow title="EURUSD · 1H" label="Result: Buy with 72 percent confidence. Entry 1.0842, stop loss 1.0815, break even 1.0870, take profit 1.0912. Invalid if a candle closes below 1.0815.">
      <div className="wl-call">
        <p className="wl-call__top">
          <span className="wl-call__v">
            <Arrow d={UP} />
            BUY
          </span>
          <span className="wl-call__c">
            <b>72%</b> confidence
          </span>
        </p>
        <dl className="wl-call__tiles">
          {[
            ["Entry", "1.0842", ""],
            ["Stop loss", "1.0815", "is-sell"],
            ["Break even", "1.0870", ""],
            ["Take profit", "1.0912", "is-buy"],
          ].map(([k, v, c]) => (
            <div key={k} className={c}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="wl-call__inv">
          <b>Invalid if</b> a candle closes below 1.0815.
        </p>
      </div>
    </AppWindow>
  );
}

/** Step 3: the journal with the new trade on top. */
export function JournalWindow() {
  const rows: Array<[string, string, "buy" | "sell", string, boolean]> = [
    ["Today", "EURUSD", "buy", "Open", true],
    ["Dec 11", "GBPUSD", "sell", "+1.8R", false],
    ["Dec 10", "NAS100", "buy", "−1.0R", false],
    ["Dec 9", "XAUUSD", "buy", "+2.4R", false],
  ];
  return (
    <AppWindow title="Journal" label="The journal: a new EURUSD buy was just added, followed by earlier trades with their results.">
      <ul className="wl-tbl">
        {rows.map(([d, p, dir, r, fresh]) => (
          <li key={d + p} className={fresh ? "is-new" : ""}>
            <span className="wl-muted">{d}</span>
            <b>{p}</b>
            <span className={`wl-dir wl-dir--${dir}`}>
              <Arrow d={dir === "buy" ? UP : DOWN} />
              {dir === "buy" ? "BUY" : "SELL"}
            </span>
            <span className={r.startsWith("+") ? "wl-pos" : r.startsWith("−") ? "wl-neg" : "wl-muted"}>{r}</span>
          </li>
        ))}
      </ul>
    </AppWindow>
  );
}

/** Risk calculator. */
export function CalcWindow() {
  return (
    <AppWindow title="Risk calculator" label="Risk calculator: account 25,000 dollars, risk 1 percent, stop loss 27 pips gives a position of 0.92 lots.">
      <dl className="wl-kv">
        {[
          ["Instrument", "EURUSD"],
          ["Account", "$25,000"],
          ["Risk per trade", "1%"],
          ["Stop loss", "27 pips"],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="wl-calc">
        <span>Position size</span>
        <b>0.92 lots</b>
        <em>Risk $250</em>
      </div>
    </AppWindow>
  );
}

/** History of past analyses. */
export function HistoryWindow() {
  const rows: Array<[string, string, "buy" | "sell" | "none", string, string]> = [
    ["EURUSD · 1H", "BUY", "buy", "72%", "Today"],
    ["GBPUSD · 4H", "SELL", "sell", "68%", "Dec 13"],
    ["NAS100 · 15M", "NO TRADE", "none", "28%", "Dec 12"],
    ["XAUUSD · 1H", "BUY", "buy", "66%", "Dec 11"],
  ];
  return (
    <AppWindow title="History" label="History of past analyses: EURUSD buy, GBPUSD sell, NAS100 no trade and XAUUSD buy, each with its confidence.">
      <ul className="wl-tbl wl-tbl--hist">
        {rows.map(([p, v, k, c, d]) => (
          <li key={p}>
            <b>{p}</b>
            <span className={`wl-dir wl-dir--${k}`}>
              {k !== "none" && <Arrow d={k === "buy" ? UP : DOWN} />}
              {v}
            </span>
            <span className="wl-num">{c}</span>
            <span className="wl-muted">{d}</span>
          </li>
        ))}
      </ul>
    </AppWindow>
  );
}

/** Journal statistics. */
export function StatsWindow() {
  return (
    <AppWindow title="Your numbers" label="Journal statistics: 62 percent win rate, average risk-reward 1 to 2.22, result plus 2,131 dollars.">
      <div className="wl-equity">
        <svg viewBox="0 0 600 120" preserveAspectRatio="none">
          <path className="wl-equity__fill" d="M0 104 L50 96 L100 100 L150 74 L200 82 L250 52 L300 60 L350 34 L400 44 L450 20 L500 28 L550 10 L600 6 L600 120 L0 120Z" />
          <path pathLength={1} className="wl-equity__line" d="M0 104 L50 96 L100 100 L150 74 L200 82 L250 52 L300 60 L350 34 L400 44 L450 20 L500 28 L550 10 L600 6" />
        </svg>
      </div>
      <dl className="wl-kv">
        {[
          ["Win rate", "62%"],
          ["Avg. risk-reward", "1 : 2.22"],
          ["Result", "+$2,131"],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </AppWindow>
  );
}

/** The honest answer. */
export function NoTradeWindow() {
  return (
    <AppWindow title="NAS100 · 15M" label="Result: No trade with 28 percent confidence. Price is chopping inside a range. Revisit if price closes outside the range.">
      <div className="wl-call">
        <p className="wl-call__top">
          <span className="wl-call__v wl-call__v--none">
            <Arrow d="M5 12h14" />
            NO TRADE
          </span>
          <span className="wl-call__c">
            <b>28%</b> confidence
          </span>
        </p>
        <p className="wl-none">Price is chopping inside a range. There is no clean setup.</p>
        <p className="wl-call__inv">
          <b>Revisit if</b> price closes outside the range.
        </p>
      </div>
    </AppWindow>
  );
}
