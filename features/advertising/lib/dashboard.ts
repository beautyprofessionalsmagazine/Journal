import {
  campaignSchema,
  effectiveStatus,
  type Campaign,
  type CampaignInput,
} from "./model";

export const AD_TABS = [
  ["campaigns", "Кампании"],
  ["assets", "Медиатека"],
  ["placements", "Размещения"],
  ["calendar", "Календарь"],
  ["analytics", "Статистика"],
] as const;
export const AD_STATUSES = [
  "draft",
  "scheduled",
  "live",
  "paused",
  "ended",
  "archived",
] as const;
export const FORMAT_LABELS: Record<CampaignInput["format"], string> = {
  top: "Над шапкой журнала",
  section: "Между разделами",
  inline: "Внутри статьи",
  video: "Видео",
};
export type AdSlot = {
  value: string;
  label: string;
  available: boolean;
  count: number;
};
export type AdParams = Record<string, string | undefined>;
export function advertisingUrl(params: AdParams, changes: AdParams = {}) {
  const query = new URLSearchParams();
  for (const key of [
    "tab",
    "q",
    "status",
    "sort",
    "priority",
    "page",
    "days",
    "slot",
    "date",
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
  // Draft-only records have no live version. Active schedules remain the published source of truth.
  return c.state === "draft" ? c.draft || c.data : c.data;
}
export function utcLabel(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    hour12: false,
  }).format(new Date(value));
}
export function filterCampaigns(
  campaigns: Campaign[],
  params: AdParams,
  now: Date,
) {
  const query = (params.q || "").slice(0, 100).toLowerCase();
  return campaigns
    .filter((c) => {
      const d = c.draft || c.data;
      const priority = campaignDisplay(c).priority;
      return (
        (!query ||
          `${d.name} ${d.advertiser} ${c.data.name} ${c.data.advertiser}`
            .toLowerCase()
            .includes(query)) &&
        (!params.status || effectiveStatus(c, now) === params.status) &&
        (params.priority === "high"
          ? priority >= 70
          : params.priority === "medium"
            ? priority >= 40 && priority < 70
            : params.priority === "low"
              ? priority < 40
              : true)
      );
    })
    .sort((a, b) => {
      const x = campaignDisplay(a),
        y = campaignDisplay(b);
      return (
        (params.sort === "name"
          ? (a.draft || a.data).name.localeCompare(
              (b.draft || b.data).name,
              "ru-RU",
            )
          : params.sort === "start"
            ? Date.parse(x.startsAt) - Date.parse(y.startsAt)
            : params.sort === "priority"
              ? y.priority - x.priority
              : new Date(b.updatedAt).getTime() -
                new Date(a.updatedAt).getTime()) || a.id.localeCompare(b.id)
      );
    });
}
