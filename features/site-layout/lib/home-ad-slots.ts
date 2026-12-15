import type {
  SitePageLayout,
  SectionConfig,
  LayoutInventory,
} from "./registry";
import { resolveLayout } from "./resolve";
import { canInsertAd, invalidAdGaps } from "./ad-gaps";

export function homeAdSlot(section: SectionConfig) {
  return `${section.variant === "withAd" ? "feed" : "home"}:${section.id}`;
}
export function homeAdSlots(
  layout: SitePageLayout,
  inventory: LayoutInventory,
) {
  const slots = layout.headerAd === false ? [] : ["top"];
  const visible = resolveLayout(layout, inventory)
    .filter((s) => s.config.enabled && s.available)
    .map((s) => s.config);
  const invalid = new Set(invalidAdGaps(visible));
  const sections = visible.filter((s) => !invalid.has(s));
  for (const [i, section] of sections.entries()) {
    if (
      section.type === "adPlacement" ||
      section.variant === "withAd" ||
      (layout.pageKey === "home" &&
        layout.automaticAds !== false &&
        canInsertAd(section, sections[i + 1]))
    )
      slots.push(homeAdSlot(section));
  }
  if (
    (layout.pageKey === "articles" || layout.pageKey.startsWith("category:")) &&
    (layout.listingAd ?? layout.pageKey !== "articles")
  )
    slots.push("category:content");
  return slots;
}
