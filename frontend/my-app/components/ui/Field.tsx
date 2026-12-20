"use client";

import { forwardRef, useId, useState } from "react";
import { IconEye, IconEyeOff } from "@/components/icons";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-xl border border-line-strong bg-surface px-3.5 text-ink placeholder:text-subtle shadow-[inset_0_1px_0_rgb(0_0_0/0.02)] transition-[border-color,box-shadow] focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15 disabled:opacity-60 aria-[invalid=true]:border-danger";

type FieldShellProps = {
  label?: string;
  hint?: React.ReactNode;
  error?: string;
  id: string;
  children: React.ReactNode;
  className?: string;
  trailing?: React.ReactNode;
};

function FieldShell({ label, hint, error, id, children, className, trailing }: FieldShellProps) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      {label || trailing ? (
        <div className="flex items-center justify-between gap-2">
          {label ? (
            <label htmlFor={id} className="text-sm font-semibold text-ink">
              {label}
            </label>
          ) : (
            <span />
          )}
          {trailing}
        </div>
      ) : null}
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: React.ReactNode;
  error?: string;
  containerClassName?: string;
  trailing?: React.ReactNode;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, className, containerClassName, id, type, trailing, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [reveal, setReveal] = useState(false);
  const isPassword = type === "password";

  return (
    <FieldShell label={label} hint={hint} error={error} id={inputId} className={containerClassName} trailing={trailing}>
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          type={isPassword && reveal ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className={cn(control, "h-11", isPassword && "pr-11", className)}
          {...props}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setReveal((v) => !v)}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-subtle hover:text-ink"
            aria-label={reveal ? "Hide password" : "Show password"}
          >
            {reveal ? <IconEyeOff /> : <IconEye />}
          </button>
        ) : null}
      </div>
    </FieldShell>
  );
});

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  hint?: React.ReactNode;
  error?: string;
  containerClassName?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, className, containerClassName, id, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} id={inputId} className={containerClassName}>
      <textarea
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={cn(control, "min-h-28 resize-y py-3 leading-relaxed", className)}
        {...props}
      />
    </FieldShell>
  );
});

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl border border-line bg-surface-2 p-1">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            aria-pressed={value === opt.value}
            onClick={() => onChange(opt.value)}
            className={cn(
              "h-9 rounded-lg text-sm font-semibold transition-colors",
              value === opt.value ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
