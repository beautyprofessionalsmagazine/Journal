import type { HTMLAttributes } from "react";
import { ButtonLink, type ButtonLinkProps } from "./Button";
import { cn } from "@/shared/lib/cn";

export type PillTone = "neutral" | "success" | "warning" | "info" | "danger";
export type PillProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: PillTone;
  dot?: boolean;
};

/** Non-interactive status. Its written label carries meaning independently of color. */
export function Pill({
  tone = "neutral",
  dot = true,
  className,
  children,
  ...props
}: PillProps) {
  return (
    <span
      {...props}
      className={cn("bpm-status-pill", `bpm-tone-${tone}`, className)}
    >
      {dot && <span className="bpm-pill-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

/** URL-backed filter or status link, retaining the shared action focus/target contract. */
export function PillLink({
  tone = "neutral",
  className,
  children,
  ...props
}: Omit<ButtonLinkProps, "variant"> & { tone?: PillTone }) {
  return (
    <ButtonLink
      {...props}
      variant="pill"
      className={cn("bpm-status-filter", `bpm-tone-${tone}`, className)}
    >
      {children}
    </ButtonLink>
  );
}
