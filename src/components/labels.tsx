import { ArrowDown, ArrowUp, Check, Minus, X } from "lucide-react";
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
/** Logo lockup (mark and wordmark). The light-text variant shows in the dark theme; the sign-in pages are always light. */
export function Wordmark({ height = 32 }: { height?: number }) {
  const w = Math.round((height * 1880) / 380);
  return (
    <span className="ww-logo" style={{ height }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ww-logo__light" src="/brand/logo-light.png" alt="" width={w} height={height} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ww-logo__dark" src="/brand/logo-dark.png" alt="" width={w} height={height} />
    </span>
  );
}
