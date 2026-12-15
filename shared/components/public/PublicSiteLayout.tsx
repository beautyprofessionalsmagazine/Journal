import { typographyStyle } from "@/features/site-layout/lib/typography";
import { PageMeasurement } from "@/features/analytics/components/PageMeasurement";
import { signPage } from "@/features/analytics/server/tokens";
import { headers } from "next/headers";
import { pageKeyForPath } from "@/features/site-layout/lib/pages";
import { LayoutRenderer } from "@/features/site-layout/components/LayoutRenderer";
import { getLayoutInventory } from "@/features/site-layout/server/inventory";
import { getPublicAdPlan } from "@/features/advertising/server/queries";
import { AdUnit, AdPageScope } from "@/features/advertising/components/AdUnit";
import { getPublishedLayout } from "@/features/site-layout/server/queries";
import type { ReactNode } from "react";

import { SiteFooter } from "@/shared/components/public/SiteFooter";
import { SiteHeader } from "@/shared/components/public/SiteHeader";
import { getPublicNavigation } from "@/shared/server/public-navigation";

type PublicSiteLayoutProps = {
  children: ReactNode;
  previewAds?: import("@/features/advertising/lib/model").AdSelection[];
};

export async function PublicSiteLayout({
  children,
  previewAds,
}: PublicSiteLayoutProps) {
  const path = (await headers()).get("x-journal-pathname") || "/";
  const measurementToken = previewAds === undefined ? signPage(path) : "";
  const ads = previewAds || (await getPublicAdPlan());
  const top = ads.find((ad) => ad.slot === "top");
  const layout = await getPublishedLayout();
  const pageKey = pageKeyForPath(
    (await headers()).get("x-journal-pathname") || "/",
  );
  const pageLayout =
    pageKey && pageKey !== "home" ? await getPublishedLayout(pageKey) : null;
  const inventory = pageLayout ? await getLayoutInventory() : null;
  const navigation = await getPublicNavigation(layout.hiddenNavigation, layout);
  return (
    <AdPageScope plan={ads[0]} preview={!!previewAds} key={ads[0]?.turns.map(t=>t.campaign.id).join(",")}>
      {measurementToken && (
        <PageMeasurement token={measurementToken} path={path} />
      )}
      <div
        id="top"
        className="site-shell min-h-screen text-black"
        style={typographyStyle(layout.typography)}
      >
        <a
          className="fixed left-4 top-4 z-[700] -translate-y-24 bg-black px-4 py-3 text-sm font-semibold text-white transition-transform focus:translate-y-0"
          href="#main-content"
        >
          Skip to content
        </a>
        {top && <AdUnit ad={top} preview={!!previewAds} />}
        <SiteHeader navigation={navigation} />
        <div id="main-content" tabIndex={-1}>
          {pageLayout && inventory ? (
            <LayoutRenderer
              layout={pageLayout}
              inventory={inventory}
              nativeContent={children}
            />
          ) : (
            children
          )}
          {ads
            .filter((ad) => ad.slot === "category:content")
            .map((ad) => (
              <div className="site-container py-8" key={ad.slot}>
                <AdUnit ad={ad} preview={!!previewAds} />
              </div>
            ))}
        </div>
        <SiteFooter navigation={navigation} />
      </div>
    </AdPageScope>
  );
}
