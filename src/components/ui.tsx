// Small shadcn-style building blocks. Styles live in src/styles/ui.css.
import type { ReactNode } from "react";
import { AlertTriangle, CircleCheck, CircleX, Info } from "lucide-react";

export function Card({ children, className = "", featured = false }: { children: ReactNode; className?: string; featured?: boolean }) {
  return <div className={`ui-card ${featured ? "ui-card--featured" : ""} ${className}`}>{children}</div>;
}

export function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="ui-card__header">
      <div>
        <h3 className="ui-card__title">{title}</h3>
        {description && <p className="ui-card__desc">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function CardContent({ children, flush = false, className = "" }: { children: ReactNode; flush?: boolean; className?: string }) {
  return <div className={`${flush ? "ui-card__content--flush" : "ui-card__content"} ${className}`}>{children}</div>;
}

export function CardFooter({ children }: { children: ReactNode }) {
  return <div className="ui-card__footer">{children}</div>;
}

export function StatCard({ label, value, note, icon }: { label: string; value: ReactNode; note?: ReactNode; icon?: ReactNode }) {
  return (
    <Card>
      <CardContent>
        <p className="ui-stat__label">
          {label}
          {icon}
        </p>
        <p className="ui-stat__value">{value}</p>
        {note && <p className="ui-stat__note">{note}</p>}
      </CardContent>
    </Card>
  );
}

type BadgeVariant = "default" | "secondary" | "outline" | "buy" | "sell" | "warn";
export function Badge({ children, variant = "default" }: { children: ReactNode; variant?: BadgeVariant }) {
  return <span className={`ui-badge ${variant === "default" ? "" : `ui-badge--${variant}`}`}>{children}</span>;
}

type AlertVariant = "default" | "destructive" | "warn" | "success";
const ALERT_ICON = { default: Info, destructive: CircleX, warn: AlertTriangle, success: CircleCheck };
export function Alert({ title, children, variant = "default" }: { title: ReactNode; children?: ReactNode; variant?: AlertVariant }) {
  const Icon = ALERT_ICON[variant];
  return (
    <div className={`ui-alert ${variant === "default" ? "" : `ui-alert--${variant}`}`} role={variant === "destructive" ? "alert" : "status"}>
      <Icon />
      <p className="ui-alert__title">{title}</p>
      {children && <div className="ui-alert__desc">{children}</div>}
    </div>
  );
}

export function Progress({ value, max = 100, warn = false, label, small = false }: { value: number; max?: number; warn?: boolean; label: string; small?: boolean }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div
      className={`ui-progress ${warn ? "ui-progress--warn" : ""} ${small ? "ui-progress--sm" : ""}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="ui-page-header">
      <div>
        <h1 className="ui-h1">{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="ui-actions">{actions}</div>}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div style={{ padding: "40px 20px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
      <p className="ui-semibold">{title}</p>
      {description && <p className="ui-muted" style={{ maxWidth: 360 }}>{description}</p>}
      {action && <div style={{ marginTop: 10 }}>{action}</div>}
    </div>
  );
}
