import { planAds, type Asset, type Campaign, type PageContext } from "./model";
export function campaignPreviewPlan(
  original: Campaign,
  assets: Asset[],
  context: PageContext,
  time: Date,
) {
  const campaign: Campaign = {
    ...original,
    data: original.draft || original.data,
    state: "active",
  };
  return { time, ads: planAds([campaign], assets, context, time) };
}
