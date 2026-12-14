import type { SectionConfig } from "./registry";

export function canInsertAd(left?: SectionConfig, right?: SectionConfig) {
  return (
    !!left &&
    !!right &&
    left.type !== "adPlacement" &&
    right.type !== "adPlacement" &&
    !(left.type === "hero" && right.type === "aboutMagazine")
  );
}

/** Work on effective reading order, including hidden/unavailable content collapsing. */
export function invalidAdGaps(visible: SectionConfig[]) {
  return visible.filter(
    (section, i) =>
      section.type === "adPlacement" &&
      !canInsertAd(visible[i - 1], visible[i + 1]),
  );
}
