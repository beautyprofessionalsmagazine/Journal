"use client";

import type { ReactNode } from "react";

/** Keep cover editing inline; placement/device previews are temporarily hidden. */
export function ArticleCoverWorkspace({ children }: { children: ReactNode }) {
  return <div className="inline-cover-workspace">{children}</div>;
}
