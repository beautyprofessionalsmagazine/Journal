import {
  hasSavedCrop,
  normalizeCoverImageSettings,
  type CoverImageSettings,
  type CoverImagePlacement,
  type CoverCropMetadata,
} from "./cover-image-settings";
export type CropGroup = "landscape" | "portrait";
export const cropGroupFor = (placement: CoverImagePlacement): CropGroup =>
  placement === "articleHero" || placement === "portraitRail"
    ? "portrait"
    : "landscape";
export function groupedCropSettings(
  value: CoverImageSettings,
): CoverImageSettings {
  const settings = normalizeCoverImageSettings(value);
  if (settings.cropGroups) return settings;
  settings.cropGroups = {
    landscape: settings.crops.homepageFeature,
    portrait: settings.crops.articleHero,
  };
  settings.cropOverrides = [];
  for (const placement of [
    "storyCard",
    "portraitRail",
    "socialShare",
  ] as const) {
    if (
      hasSavedCrop(settings.crops[placement]) &&
      (placement === "socialShare" ||
        settings.crops[placement].rotation !==
          settings.cropGroups[cropGroupFor(placement)].rotation ||
        JSON.stringify(settings.crops[placement].croppedArea) !==
          JSON.stringify(
            settings.cropGroups[cropGroupFor(placement)].croppedArea,
          ))
    )
      settings.cropOverrides.push(placement);
  }
  return settings;
}
export function effectiveGroupCrop(
  settings: CoverImageSettings,
  placement: CoverImagePlacement,
): CoverCropMetadata {
  return settings.cropGroups && !settings.cropOverrides?.includes(placement)
    ? settings.cropGroups[cropGroupFor(placement)]
    : settings.crops[placement];
}
export function expandCropGroups(
  settings: CoverImageSettings,
): CoverImageSettings {
  return {
    ...settings,
    crops: Object.fromEntries(
      Object.keys(settings.crops).map((key) => [
        key,
        effectiveGroupCrop(settings, key as CoverImagePlacement),
      ]),
    ) as CoverImageSettings["crops"],
  };
}
