import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUp, CandlestickChart } from "lucide-react";
import { Badge, Card, CardContent, Progress } from "./ui";

/** Preview of a result card, shown beside the auth forms. Example values only. */
function ResultPreview() {
  const rows: Array<[string, string, string]> = [
    ["Take profit 2", "1.09120", "var(--ui-buy)"],
    ["Take profit 1", "1.08870", "var(--ui-buy)"],
    ["Entry", "1.08420", "var(--ui-info)"],
    ["Stop loss", "1.08150", "var(--ui-sell)"],
  ];
  return (
    <Card className="ui-auth__preview">
      <CardContent className="ui-stack">
        <div style={{ display: "flex", gap: 8 }}>
          <Badge variant="outline">EURUSD</Badge>
          <Badge variant="outline">H1</Badge>
        </div>
        <p className="ui-verdict ui-verdict--buy">
          <ArrowUp /> BUY
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Progress value={72} label="Confidence" small />
          <span className="ui-num ui-medium" style={{ whiteSpace: "nowrap" }}>
            72% confidence
          </span>
        </div>
      </CardContent>
      <ul className="ui-levels" style={{ borderTop: "1px solid var(--ui-border)" }}>
        {rows.map(([name, value, color]) => (
          <li key={name}>
            <span className="ui-levels__dot" style={{ background: color }} aria-hidden="true" />
            <span className="ui-levels__name">{name}</span>
            <span className="ui-levels__value">{value}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="ui">
      <div className="ui-auth">
        <div className="ui-auth__form">
          <Link href="/" className="ui-brand" style={{ alignSelf: "flex-start" }}>
            <span className="ui-brand__mark">
              <CandlestickChart />
            </span>
            <span className="ui-brand__name">Wickwise</span>
          </Link>
          <div className="ui-auth__body">
            <div className="ui-auth__inner">{children}</div>
          </div>
          <p className="ui-xs ui-muted" style={{ textAlign: "center" }}>
            <Link className="ui-link" href="/legal/terms">
              Terms
            </Link>{" "}
            ·{" "}
            <Link className="ui-link" href="/legal/privacy">
              Privacy
            </Link>{" "}
            · Not financial advice.
          </p>
        </div>
        <div className="ui-auth__aside" aria-hidden="true">
          <ResultPreview />
          <p className="ui-auth__quote">Upload a chart. Get a verdict, levels and the reasons behind them in seconds.</p>
        </div>
      </div>
    </div>
  );
}
