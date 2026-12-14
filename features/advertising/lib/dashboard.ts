import { campaignSchema, type Campaign } from "./model";

export const AD_TABS = [
  ["campaigns", "Кампании"],
  ["assets", "Медиатека"],
  ["placements", "Размещения"],
  ["calendar", "Календарь"],
  ["analytics", "Статистика"],
] as const;
export const AD_STATUSES = ["active", "paused", "draft", "archived"] as const;
export type AdParams = Record<string, string | undefined>;
export function advertisingUrl(params: AdParams, changes: AdParams = {}) {
  const query = new URLSearchParams();
  for (const key of [
    "tab",
    "q",
    "status",
    "sort",
    "selected",
    "page",
    "days",
    "banner",
    "assetq",
  ])
    if ({ ...params, ...changes }[key])
      query.set(key, { ...params, ...changes }[key]!);
  return `/admin/advertising${query.size ? `?${query}` : ""}`;
}
export function editorUrl(id: string, returnTo?: string) {
  return `/admin/advertising/${id}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;
}
export function safeAdvertisingReturn(value?: string) {
  return value && /^\/admin\/advertising(?:\?[^#]*)?$/.test(value)
    ? value
    : "/admin/advertising";
}
export function campaignChanged(c: Campaign) {
  if (!c.draft) return false;
  const draft = campaignSchema.safeParse(c.draft);
  return (
    !draft.success ||
    JSON.stringify(draft.data) !== JSON.stringify(campaignSchema.parse(c.data))
  );
}
export function campaignDisplay(c: Campaign) {
  // Draft-only records have no live version. Published fields remain the published source of truth.
  return c.state === "draft" ? c.draft || c.data : c.data;
}
export function filterCampaigns(campaigns: Campaign[], params: AdParams) {
  const q = (params.q || "").trim().slice(0, 100).toLowerCase();
  return campaigns
    .filter(
      (c) =>
        (!params.status || params.status === c.state) &&
        [c.data, c.draft].some(
          (d) => d && (d.name + " " + d.advertiser).toLowerCase().includes(q),
        ),
    )
    .sort(
      (a, b) =>
        AD_STATUSES.indexOf(a.state) - AD_STATUSES.indexOf(b.state) ||
        (a.state === "active"
          ? a.data.rotationOrder - b.data.rotationOrder
          : new Date(b.updatedAt).getTime() -
            new Date(a.updatedAt).getTime()) ||
        a.id.localeCompare(b.id),
    );
}
