import type { Direction, TradeResult, Verdict } from "@/lib/types";
import { Icon } from "./Icon";

/** Direction word plus arrow. Never colour alone. */
export function DirectionLabel({ direction }: { direction: Direction }) {
  return (
    <span className={`ww-dir ww-dir--${direction}`}>
      <Icon name={direction === "buy" ? "up" : "down"} /> {direction === "buy" ? "Buy" : "Sell"}
    </span>
  );
}

export function VerdictLabel({ verdict }: { verdict: Verdict }) {
  if (verdict === "none") {
    return (
      <span className="ww-dir ww-muted">
        <Icon name="minus" /> No trade
      </span>
    );
  }
  return <DirectionLabel direction={verdict} />;
}

const RESULT: Record<TradeResult, { icon: "check" | "cross" | "minus"; label: string; cls: string }> = {
  win: { icon: "check", label: "Win", cls: "ww-result--win" },
  loss: { icon: "cross", label: "Loss", cls: "ww-result--loss" },
  breakeven: { icon: "minus", label: "Breakeven", cls: "ww-result--be" },
  open: { icon: "minus", label: "Open", cls: "ww-result--be" },
};

export function ResultLabel({ result }: { result: TradeResult }) {
  const r = RESULT[result];
  return (
    <span className={`ww-result ${r.cls}`}>
      <Icon name={r.icon} /> {r.label}
    </span>
  );
}

export function Disclaimer({ className = "" }: { className?: string }) {
  return <p className={`caption ww-muted ${className}`}>Not financial advice.</p>;
}

export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <span className="ww-wordmark" style={{ fontSize: size }}>
      Wickwise
    </span>
  );
}
