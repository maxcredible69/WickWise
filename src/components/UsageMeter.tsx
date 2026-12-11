import { formatDate } from "@/lib/format";

export function UsageMeter({ used, limit, resetsAt }: { used: number; limit: number; resetsAt?: string }) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  const near = pct >= 90;
  const reset = resetsAt ? `Resets ${formatDate(resetsAt)}.` : "";
  const note = used >= limit ? `Limit reached. ${reset}` : near ? `Almost at your limit. ${reset}` : reset;
  return (
    <div className={`ww-meter ${near ? "ww-meter--near" : ""}`}>
      <div className="ww-meter__head">
        <span className="label">Analyses this month</span>
        <span className="body-sm ww-num">
          {used} of {limit}
        </span>
      </div>
      <div className="ww-meter__track" role="progressbar" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={used} aria-label="Analyses used this month">
        <div className="ww-meter__fill" style={{ width: `${pct}%` }} />
      </div>
      {note && <p className="ww-meter__note caption">{note}</p>}
    </div>
  );
}
