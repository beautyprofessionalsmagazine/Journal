"use client";

import { useEffect, useRef, type InputHTMLAttributes } from "react";
import { cn } from "@/shared/lib/cn";

export function Checkbox({ indeterminate = false, className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { indeterminate?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return <input {...props} ref={ref} type="checkbox" className={cn("journal-checkbox", className)} />;
}
