import type { ReactNode } from "react";
import { PublicSiteLayout } from "@/shared/components/public";
/** Remount the page-level serving/measurement scope on each navigation. */
export default function PublicTemplate({ children }: { children: ReactNode }) {
  return <PublicSiteLayout>{children}</PublicSiteLayout>;
}
