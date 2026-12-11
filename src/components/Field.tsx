import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

interface Common {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  numeric?: boolean;
  /** Extra element right of the label, e.g. "Forgot password?" */
  labelAside?: ReactNode;
  className?: string;
}

function Wrap({ id, label, hint, error, labelAside, className = "", children }: Common & { id: string; children: ReactNode }) {
  return (
    <div className={`ui-field ${className}`}>
      <div className="ui-label-row">
        <label className="ui-label" htmlFor={id}>
          {label}
        </label>
        {labelAside}
      </div>
      {children}
      {error ? (
        <p className="ui-error" id={`${id}-msg`}>
          {error}
        </p>
      ) : hint ? (
        <p className="ui-help" id={`${id}-msg`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({ label, hint, error, numeric, labelAside, className, ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error} labelAside={labelAside} className={className}>
      <input
        id={id}
        className={`ui-input ${numeric ? "ui-num" : ""}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        inputMode={numeric ? "decimal" : rest.inputMode}
        {...rest}
      />
    </Wrap>
  );
}

export function SelectField({ label, hint, error, className, children, ...rest }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error} className={className}>
      <select id={id} className="ui-input ui-select" aria-invalid={error ? true : undefined} {...rest}>
        {children}
      </select>
    </Wrap>
  );
}

export function TextAreaField({ label, hint, error, className, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error} className={className}>
      <textarea id={id} className="ui-input ui-textarea" aria-invalid={error ? true : undefined} {...rest} />
    </Wrap>
  );
}
