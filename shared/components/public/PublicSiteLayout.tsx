import { getPublishedLayout } from "@/features/site-layout/server/queries";
import type { ReactNode } from "react";

import { SiteFooter } from "@/shared/components/public/SiteFooter";
import { SiteHeader } from "@/shared/components/public/SiteHeader";
import { getPublicNavigation } from "@/shared/server/public-navigation";

type PublicSiteLayoutProps = {
  children: ReactNode;
};

export async function PublicSiteLayout({ children }: PublicSiteLayoutProps) {
  const layout = await getPublishedLayout();
  const navigation = await getPublicNavigation(layout.hiddenNavigation);
  return (
    <div className="site-shell min-h-screen text-black">
      <a
        className="fixed left-4 top-4 z-[700] -translate-y-24 bg-black px-4 py-3 text-sm font-semibold text-white transition-transform focus:translate-y-0"
        href="#main-content"
      >
        Skip to content
      </a>
      <SiteHeader navigation={navigation} />
      <div id="main-content" tabIndex={-1}>
        {children}
      </div>
      <SiteFooter navigation={navigation} />
    </div>
  );
}
