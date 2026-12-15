"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SiteHeader } from "@/shared/components/public/SiteHeader";
import { SiteFooter } from "@/shared/components/public/SiteFooter";
import type { PublicNavigationItem } from "@/shared/config/navigation";
import { configureNavigation } from "@/shared/config/navigation";
import { AdUnit } from "@/features/advertising/components/AdUnit";
import {
  planAds,
  type Campaign,
  type Asset,
} from "@/features/advertising/lib/model";
import { PreviewAds } from "./ArticleLayoutPreview";
import type { TiptapDocument } from "@/features/articles/types/article";
import {
  type ArticleAdSetting,
  articlePositions,
  templateSetting,
} from "@/features/advertising/lib/article-slots";
import { homeAdSlots } from "../lib/home-ad-slots";
import { LayoutRenderer } from "./LayoutRenderer";
import {
  layoutSchema,
  type LayoutInventory,
  type SitePageLayout,
} from "../lib/registry";
/** Authenticated iframe bridge. The same renderer owns both public and working compositions. */
export function InteractivePreview({
  adInventory,
  articleDefault,
  initial,
  inventory,
  nativeContent,
  navigation,
}: {
  adInventory: { campaigns: Campaign[]; assets: Asset[] };
  articleDefault?: ArticleAdSetting;
  initial: SitePageLayout;
  inventory: LayoutInventory;
  nativeContent: ReactNode;
  navigation: PublicNavigationItem[];
}) {
  const [layout, setLayout] = useState(initial);
  const [selected, setSelected] = useState("");
  const [editing, setEditing] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (
        e.source !== window.parent ||
        e.origin !== location.origin ||
        e.data?.type !== "journal-layout-update"
      )
        return;
      const parsed = layoutSchema.safeParse(e.data.layout);
      if (!parsed.success || parsed.data.pageKey !== initial.pageKey) return;
      setLayout(parsed.data);
      setSelected(typeof e.data.selected === "string" ? e.data.selected : "");
      setEditing(e.data.editing === true);
      if (e.data.scrollTo)
        requestAnimationFrame(() =>
          document
            .getElementById(`section-${e.data.scrollTo}`)
            ?.scrollIntoView({
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
              block: "start",
            }),
        );
    };
    window.addEventListener("message", receive);
    window.parent.postMessage(
      { type: "journal-layout-ready" },
      location.origin,
    );
    return () => window.removeEventListener("message", receive);
  }, [initial.pageKey]);
  const slots = homeAdSlots(layout, inventory);
  const body =
    layout.pageKey === "article"
      ? articlePositions(
          inventory.articles[0]?.contentJson as TiptapDocument,
          templateSetting(layout.articleAdCount, slots, articleDefault),
        )
      : undefined;
  const ads = planAds(
    adInventory.campaigns,
    adInventory.assets,
    {
      page: "home",
      slots: [...slots, ...(body?.slots ?? [])],
      boundaries: body?.boundaries,
    },
    new Date(),
  );
  const top = ads.find((ad) => ad.slot === "top");
  const visibleNavigation =
    layout.pageKey === "home"
      ? configureNavigation(navigation, layout)
      : navigation;
  return (
    <div
      ref={root}
      className={`composer-live-preview ${editing ? "is-editing" : ""}`}
      onSubmitCapture={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onClickCapture={(e) => {
        const target = e.target as HTMLElement;
        const section = target.closest<HTMLElement>("[data-section-id]");
        if (editing && section) {
          e.preventDefault();
          e.stopPropagation();
          window.parent.postMessage(
            { type: "journal-layout-select", id: section.dataset.sectionId },
            location.origin,
          );
        } else if (target.closest("a,button,input,select,textarea")) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {top ? (
        <AdUnit ad={top} preview />
      ) : (
        editing &&
        layout.headerAd !== false && (
          <div className="ad-slot-placeholder">
            Над шапкой · нет подходящей кампании
          </div>
        )
      )}
      <SiteHeader navigation={visibleNavigation} />
      <LayoutRenderer
        preview
        ads={ads}
        layout={layout}
        inventory={inventory}
        nativeContent={
          <PreviewAds.Provider value={ads}>{nativeContent}</PreviewAds.Provider>
        }
        editing={editing}
        selected={selected}
      />
      <SiteFooter navigation={visibleNavigation} />
    </div>
  );
}
