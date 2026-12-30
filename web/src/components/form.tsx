"use client";

import { createContext, useContext, useId, useState } from "react";
import { ApiError } from "@/lib/api";
import { Button } from "./button";

// Lets each field find its own error, without passing it down by hand
const FieldErrors = createContext<Record<string, string>>({});

type FormProps = {
  onSubmit: (data: FormData) => Promise<unknown>;
  submitLabel: string;
  onCancel?: () => void;
  children: React.ReactNode;
};

export function Form({ onSubmit, submitLabel, onCancel, children }: FormProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<{ message: string; fields: Record<string, string> }>();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(undefined);
    try {
      await onSubmit(new FormData(event.currentTarget));
    } catch (err) {
      const fields = err instanceof ApiError ? err.fields : {};
      setError({ message: err instanceof Error ? err.message : "Something went wrong", fields });
    } finally {
      setSaving(false);
    }
  }

  return (
    <FieldErrors value={error?.fields ?? {}}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {children}
        {error && (
          <p role="alert" className="rounded-box bg-danger-soft px-3 py-2 text-sm text-danger">
            {error.message}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-1">
          {onCancel && <Button onClick={onCancel}>Cancel</Button>}
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Please wait…" : submitLabel}
          </Button>
        </div>
      </form>
    </FieldErrors>
  );
}

const inputStyle =
  "w-full rounded-box border border-field bg-white px-3.5 pt-3.5 pb-3 text-base transition-colors placeholder:text-muted/75 hover:border-ink focus:border-primary focus:outline-1 focus:outline-offset-0 focus:outline-primary aria-invalid:border-danger disabled:border-line disabled:text-muted";

type FieldProps = { label: string; name: string; hint?: string };

function useField(name: string, hint?: string) {
  const id = useId();
  const errors = useContext(FieldErrors);
  // A list reports its error as "childrenAges.0", so that counts for "childrenAges" too
  const key = Object.keys(errors).find((k) => k === name || k.startsWith(`${name}.`));
  const error = key && errors[key];
  const note = error || hint;
  return { id, error, note, input: { id, name, "aria-invalid": !!error, "aria-describedby": note ? `${id}-note` : undefined } };
}

function FieldFrame({ label, field, children }: { label: string; field: ReturnType<typeof useField>; children: React.ReactNode }) {
  return (
    // The name sits on the border of the box, as in Material, and it never moves or disappears
    <div className="group relative pt-2">
      <label
        htmlFor={field.id}
        className={`absolute top-0 left-2.5 z-1 max-w-[calc(100%-1.25rem)] truncate rounded-box bg-white px-1 text-[0.8125rem] leading-4 ${field.error ? "text-danger" : "text-muted group-focus-within:text-primary"}`}
      >
        {label}
      </label>
      {children}
      {field.note && (
        <p id={`${field.id}-note`} className={`mt-1 ml-3.5 text-xs ${field.error ? "text-danger" : "text-muted"}`}>
          {field.note}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, hint, name, ...props }: FieldProps & React.ComponentProps<"input">) {
  const field = useField(name, hint);
  return (
    <FieldFrame label={label} field={field}>
      <input className={inputStyle} {...props} {...field.input} />
    </FieldFrame>
  );
}

export function TextArea({ label, hint, name, ...props }: FieldProps & React.ComponentProps<"textarea">) {
  const field = useField(name, hint);
  return (
    <FieldFrame label={label} field={field}>
      <textarea rows={3} className={inputStyle} {...props} {...field.input} />
    </FieldFrame>
  );
}

export function SelectField({ label, hint, name, ...props }: FieldProps & React.ComponentProps<"select">) {
  const field = useField(name, hint);
  return (
    <FieldFrame label={label} field={field}>
      <select className={inputStyle} {...props} {...field.input} />
    </FieldFrame>
  );
}

export function Checkbox({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" className="size-5 accent-primary" {...props} />
      {label}
    </label>
  );
}

// Two fields side by side, or stacked on a phone
export const FieldRow = ({ children }: { children: React.ReactNode }) => <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
