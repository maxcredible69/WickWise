import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Icon } from "./Icon";

interface Common {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  numeric?: boolean;
  wide?: boolean;
}

function Wrap({ id, label, hint, error, wide, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div className="ww-field" style={wide ? { maxWidth: "none" } : undefined}>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="ww-field__error caption" id={`${id}-msg`}>
          <Icon name="cross" /> {error}
        </p>
      ) : hint ? (
        <p className="ww-field__hint caption" id={`${id}-msg`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({ label, hint, error, numeric, wide, className = "", ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error} wide={wide}>
      <input
        id={id}
        className={`ww-input ${numeric ? "ww-num" : ""} ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        inputMode={numeric ? "decimal" : rest.inputMode}
        {...rest}
      />
    </Wrap>
  );
}

export function SelectField({ label, hint, error, wide, children, ...rest }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error} wide={wide}>
      <select id={id} className="ww-input ww-select" aria-invalid={error ? true : undefined} {...rest}>
        {children}
      </select>
    </Wrap>
  );
}

export function TextAreaField({ label, hint, error, wide, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} error={error} wide={wide}>
      <textarea id={id} className="ww-input ww-textarea" aria-invalid={error ? true : undefined} {...rest} />
    </Wrap>
  );
}
