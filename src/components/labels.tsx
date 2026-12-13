import { ArrowDown, ArrowUp, Check, Minus, X } from "lucide-react";
import { Logo } from "./Logo";
import type { Direction, TradeResult, Verdict } from "@/lib/types";
import { Badge } from "./ui";

/** Direction word plus arrow, never colour alone. */
export function DirectionLabel({ direction }: { direction: Direction }) {
  return direction === "buy" ? (
    <Badge variant="buy">
      <ArrowUp /> Buy
    </Badge>
  ) : (
    <Badge variant="sell">
      <ArrowDown /> Sell
    </Badge>
  );
}

export function VerdictLabel({ verdict }: { verdict: Verdict }) {
  if (verdict === "none") {
    return (
      <Badge variant="secondary">
        <Minus /> No trade
      </Badge>
    );
  }
  return <DirectionLabel direction={verdict} />;
}

export function ResultLabel({ result }: { result: TradeResult }) {
  switch (result) {
    case "win":
      return (
        <Badge variant="buy">
          <Check /> Win
        </Badge>
      );
    case "loss":
      return (
        <Badge variant="sell">
          <X /> Loss
        </Badge>
      );
    case "breakeven":
      return (
        <Badge variant="outline">
          <Minus /> Breakeven
        </Badge>
      );
    default:
      return <Badge variant="secondary">Open</Badge>;
  }
}

export function Disclaimer() {
  return <p className="ui-xs ui-muted">Not financial advice.</p>;
}

/** Wordmark for the landing page header (old design system). */
/** The brand wordmark. `height` is kept for existing callers; it maps to the font size. */
export function Wordmark({ height = 32 }: { height?: number }) {
  return <Logo size={Math.round(height * 0.78)} />;
}
