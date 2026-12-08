import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";
import { HelpPopover } from "./HelpPopover";

export type FormFieldProps = {
  id: string;
  label: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
  error?: string;
  help?: string;
  meta?: string;
  required?: boolean;
};

export function FormField({
  id,
  label,
  children,
  className,
  action,
  error,
  help,
  meta,
  required = false,
}: FormFieldProps) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-2 flex min-h-4 items-center justify-between gap-3">
        <label className="bpm-field-label" htmlFor={id}>
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>
        <div className="flex items-center gap-2">
          {help && <HelpPopover title={label} contentId={`${id}-help`}><p>{help}</p></HelpPopover>}
          {meta ? (
            <HelpPopover title={`${label}: details`}><p>{meta}</p></HelpPopover>
          ) : null}
          {action}
        </div>
      </div>
      {children}
      {error ? (
        <p
          className="mt-2 text-xs leading-5 text-red-700"
          id={`${id}-error`}
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
