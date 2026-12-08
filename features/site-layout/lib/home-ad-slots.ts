import type {
  SitePageLayout,
  SectionConfig,
  LayoutInventory,
} from "./registry";
import { resolveLayout } from "./resolve";

export function homeAdSlot(section: SectionConfig) {
  return `${section.variant === "withAd" ? "feed" : "home"}:${section.id}`;
}
export function homeAdSlots(
  layout: SitePageLayout,
  inventory: LayoutInventory,
) {
  const slots = layout.headerAd === false ? [] : ["top"];
  const automatic = layout.automaticAds ?? true;
  for (const { config, available } of resolveLayout(layout, inventory)) {
    if (
      config.enabled &&
      available &&
      (automatic ||
        config.type === "adPlacement" ||
        config.variant === "withAd")
    )
      slots.push(homeAdSlot(config));
  }
  return slots;
}
