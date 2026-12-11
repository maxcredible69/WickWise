import type { ReactNode } from "react";

/** Key figures on hairlines, no boxes. */
export function StatRow({ items }: { items: Array<{ label: string; value: ReactNode; note?: ReactNode }> }) {
  return (
    <dl className="ww-stats">
      {items.map((i) => (
        <div key={i.label} className="ww-stat">
          <dt className="body-sm ww-muted">{i.label}</dt>
          <dd className="figure ww-num">{i.value}</dd>
          {i.note && <dd className="caption ww-muted">{i.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
