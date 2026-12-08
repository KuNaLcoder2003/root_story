"use client";

import { useFormStatus } from "react-dom";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/order-status";
import type { OrderStatus } from "@/lib/types";

/* Small building blocks shared by the store, account and admin pages. */

export function PageHead({
  lines,
  lead,
  kicker,
  children,
  as = "h1",
}: {
  lines: [string, string?];
  lead?: ReactNode;
  kicker?: string;
  children?: ReactNode;
  as?: "h1" | "h2";
}) {
  const Tag = as;
  return (
    <div className="rs-page-head">
      <div>
        {kicker && <p className="rs-kicker">{kicker}</p>}
        <Tag className="rs-h2 rs-page-title">
          <span className="rs-h-line">{lines[0]}</span>
          {lines[1] && <span className="rs-h-line rs-accent">{lines[1]}</span>}
        </Tag>
        {lead && <p className="rs-lead rs-page-lead">{lead}</p>}
      </div>
      {children && <div className="rs-page-head-actions">{children}</div>}
    </div>
  );
}

export function Alert({ tone = "info", children, role }: { tone?: "info" | "ok" | "warn" | "error"; children: ReactNode; role?: "alert" | "status" }) {
  return (
    <div className={`rs-alert rs-alert-${tone}`} role={role ?? (tone === "error" ? "alert" : "status")}>
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rs-badge rs-badge-${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "good" | "warn" | "bad" | "info"; children: ReactNode }) {
  return <span className={`rs-badge rs-badge-${tone}`}>{children}</span>;
}

interface FieldProps {
  label: string;
  name: string;
  error?: string;
  hint?: ReactNode;
}

export function TextField({ label, name, error, hint, ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = rest.id ?? `f-${name}`;
  return (
    <div className="rs-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={name} className="rs-input" aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined} {...rest} />
      {error ? (
        <p id={`${id}-err`} className="rs-field-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="rs-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextArea({ label, name, error, hint, ...rest }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = rest.id ?? `f-${name}`;
  return (
    <div className="rs-field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} name={name} className="rs-input rs-textarea" aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-err` : undefined} {...rest} />
      {error ? (
        <p id={`${id}-err`} className="rs-field-error">
          {error}
        </p>
      ) : hint ? (
        <p className="rs-hint">{hint}</p>
      ) : null}
    </div>
  );
}

export function SelectField({
  label,
  name,
  error,
  options,
  ...rest
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  const id = rest.id ?? `f-${name}`;
  return (
    <div className="rs-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} name={name} className="rs-input rs-select" aria-invalid={Boolean(error)} {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="rs-field-error">{error}</p>}
    </div>
  );
}

export function Checkbox({ label, name, ...rest }: { label: ReactNode; name: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="rs-check">
      <input type="checkbox" name={name} {...rest} />
      <span>{label}</span>
    </label>
  );
}

/** Submit button that shows a pending label while its form's action runs */
export function SubmitButton({ children, pendingLabel, className = "rs-btn" }: { children: ReactNode; pendingLabel?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? (pendingLabel ?? "Saving…") : children}
    </button>
  );
}

/** `art` is a mascot from the back of a pack, e.g. /images/mascots/spinach.webp */
export function EmptyState({ title, art, children }: { title: string; art?: string; children?: ReactNode }) {
  return (
    <div className="rs-empty">
      {art && <img className="rs-empty-art" src={art} alt="" />}
      <p className="rs-empty-title">{title}</p>
      {children}
    </div>
  );
}
