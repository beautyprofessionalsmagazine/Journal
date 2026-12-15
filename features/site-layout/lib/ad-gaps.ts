import type { SectionConfig } from "./registry";

export function canInsertAd(left?: SectionConfig, right?: SectionConfig) {
  return (
    !!left &&
    !!right &&
    left.type !== "adPlacement" &&
    right.type !== "adPlacement" &&
    !(left.type === "hero" && right.type === "aboutMagazine") &&
    !(left.type === "partners" && right.type === "distribution") &&
    !(left.type === "distribution" && right.type === "advertiseCTA")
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
