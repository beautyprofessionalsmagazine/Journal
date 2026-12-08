import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

/** Approved line action: exclusive to the admin Overview dashboard. */
export function AdminDashboardRow({
  className,
  ...props
}: ComponentProps<typeof Link>) {
  return (
    <Link className={cn("bpm-story-row bpm-row-plum", className)} {...props} />
  );
}
