"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SiteHeader } from "@/shared/components/public/SiteHeader";
import { SiteFooter } from "@/shared/components/public/SiteFooter";
import type {
  PublicNavigationItem,
  NavigationKey,
} from "@/shared/config/navigation";
import { LayoutRenderer } from "./LayoutRenderer";
import {
  layoutSchema,
  type LayoutInventory,
  type SitePageLayout,
} from "../lib/registry";
/** Authenticated iframe bridge. The same renderer owns both public and working compositions. */
export function InteractivePreview({
  initial,
  inventory,
  nativeContent,
  navigation,
}: {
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
  const keys: Record<string, NavigationKey> = {
    "/current-issue": "magazine",
    "/articles": "stories",
    "/about": "about",
    "/subscribe": "print",
  };
  const visibleNavigation =
    layout.pageKey === "home"
      ? navigation.filter(
          (item) => !layout.hiddenNavigation.includes(keys[item.href]),
        )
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
      <SiteHeader navigation={visibleNavigation} />
      <LayoutRenderer
        layout={layout}
        inventory={inventory}
        nativeContent={nativeContent}
        editing={editing}
        selected={selected}
      />
      <SiteFooter navigation={visibleNavigation} />
    </div>
  );
}
