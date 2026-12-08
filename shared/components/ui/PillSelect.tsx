"use client";
import { Select, type SelectProps } from "./Select";
import type { PillTone } from "./Pill";
import { cn } from "@/shared/lib/cn";

/** The canonical Select with semantic status presentation; keyboard behavior stays shared. */
export function PillSelect({
  tone = "neutral",
  triggerClassName,
  ...props
}: SelectProps & { tone?: PillTone }) {
  return (
    <Select
      {...props}
      icon={<span className="bpm-pill-dot" aria-hidden="true" />}
      triggerClassName={cn(
        "bpm-pill-select",
        `bpm-tone-${tone}`,
        triggerClassName,
      )}
    />
  );
}
