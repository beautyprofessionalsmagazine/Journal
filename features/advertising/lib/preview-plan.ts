import { planAds, type Asset, type Campaign, type PageContext } from "./model";
/** Saved preview uses the public planner, without measurement tokens or writes.
 * Candidates are evaluated independently; only `ads` are rendered on the page.
 */
export function campaignPreviewPlan(
  original: Campaign,
  campaigns: Campaign[],
  assets: Asset[],
  context: PageContext,
  now: Date,
) {
  const campaign: Campaign = {
    ...original,
    data: original.draft || original.data,
    state: "active",
  };
  const time = new Date(
    Math.max(now.getTime(), Date.parse(campaign.data.startsAt)),
  );
  const ads = planAds(
    campaigns.filter((c) => c.id !== campaign.id).concat(campaign),
    assets,
    context,
    time,
  );
  const candidates = context.slots.flatMap((slot) =>
    planAds([campaign], assets, { ...context, slots: [slot] }, time),
  );
  return { campaign, time, ads, candidates };
}
