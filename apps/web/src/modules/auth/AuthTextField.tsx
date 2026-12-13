import type { InputHTMLAttributes, ReactNode } from "react";
import type { FieldError } from "react-hook-form";

interface AuthTextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon?: ReactNode;
  error?: FieldError;
  trailing?: ReactNode;
}

export function AuthTextField({ label, icon, error, trailing, id, className, ...inputProps }: AuthTextFieldProps) {
  const paddingLeft = icon ? "pl-10" : "pl-3";
  const paddingRight = trailing ? "pr-10" : "pr-3";

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm text-white/70">
        {label}
      </label>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-white/40">
            {icon}
          </span>
        )}
        <input
          id={id}
          className={`w-full rounded-lg bg-surface-raised ${paddingLeft} ${paddingRight} py-2 text-white outline-none ring-1 ring-white/5 transition focus:ring-2 focus:ring-accent-lavender ${className ?? ""}`}
          {...inputProps}
        />
        {trailing && <span className="absolute inset-y-0 right-3 flex items-center">{trailing}</span>}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-sm text-red-400">
          {error.message}
        </p>
      )}
    </div>
  );
}
