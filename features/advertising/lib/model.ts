import { z } from "zod";
export const MAX_ADS_PER_PAGE = 2;
export const MAX_AD_BYTES = 4 * 1024 * 1024;
export const destinationSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => {
    try {
      const u = new URL(value);
      return (
        u.protocol === "https:" &&
        !u.username &&
        !u.password &&
        !/[\s\\]/.test(value)
      );
    } catch {
      return false;
    }
  }, "Enter an HTTPS destination without credentials.");
export const campaignSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    advertiser: z.string().trim().min(1).max(120),
    format: z.enum(["top", "section", "inline", "video"]),
    paid: z.boolean(),
    destination: z.union([z.literal(""), destinationSchema]),
    alt: z.string().trim().max(300),
    cta: z.string().trim().max(60),
    desktopAssetId: z.uuid().nullable(),
    mobileAssetId: z.uuid().nullable(),
    posterAssetId: z.uuid().nullable(),
    captionAssetId: z.uuid().nullable(),
    meaningfulAudio: z.boolean(),
    transcript: z.string().max(12000),
    startsAt: z.iso.datetime(),
    endsAt: z.iso.datetime().nullable(),
    countdown: z.boolean(),
    priority: z.number().int().min(0).max(100),
    pages: z.array(z.enum(["home", "article", "category", "other"])).max(4),
    categories: z.array(z.string().max(100)).max(20),
    articleIds: z.array(z.uuid()).max(100),
    slots: z
      .array(z.string().regex(/^(top|home:[a-zA-Z0-9_-]{1,80}|article:[12])$/))
      .max(30),
    creativeReviewed: z.boolean(),
  })
  .strict()
  .superRefine((c, ctx) => {
    if (c.endsAt && Date.parse(c.endsAt) <= Date.parse(c.startsAt))
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "End must be after start.",
      });
    if (c.countdown && !c.endsAt)
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "Countdown requires a genuine end time.",
      });
    if (c.format !== "top" && c.countdown)
      ctx.addIssue({
        code: "custom",
        path: ["countdown"],
        message: "Countdowns belong to top promotions.",
      });
  });
export type CampaignInput = z.infer<typeof campaignSchema>;
export type Campaign = {
  id: string;
  version: number;
  state: "draft" | "active" | "paused" | "archived";
  data: CampaignInput;
  draft?: CampaignInput | null;
  updatedAt: Date | string;
};
export type Asset = {
  id: string;
  url: string;
  fallbackUrl: string | null;
  mime: string;
  width: number;
  height: number;
  bytes: number;
  duration: number | null;
  kind: "static" | "animated" | "video" | "captions";
  createdAt?: Date | string;
};
export type PageContext = {
  page: "home" | "article" | "category" | "other";
  category?: string;
  articleId?: string;
  slots: string[];
  preview?: boolean;
};
export type AdSelection = {
  campaign: Campaign;
  slot: string;
  desktop: Asset;
  mobile: Asset | null;
  poster: Asset | null;
  captions: Asset | null;
  token?: string;
};
export function effectiveStatus(c: Campaign, now: Date) {
  if (c.state !== "active") return c.state;
  if (c.data.endsAt && now.getTime() >= Date.parse(c.data.endsAt))
    return "ended";
  return now.getTime() < Date.parse(c.data.startsAt) ? "scheduled" : "live";
}
export function compatible(format: CampaignInput["format"], slot: string) {
  return format === "top"
    ? slot === "top"
    : format === "section"
      ? slot.startsWith("home:")
      : format === "inline"
        ? slot.startsWith("article:")
        : slot !== "top";
}
export function campaignReadiness(c: CampaignInput, assets: Asset[]) {
  const errors: string[] = [];
  if (!c.destination || !c.alt || !c.cta)
    errors.push("Add destination, alternative text and CTA.");
  if (!c.pages.length) errors.push("Choose at least one page type.");
  const desktop = assets.find((a) => a.id === c.desktopAssetId),
    mobile = assets.find((a) => a.id === c.mobileAssetId),
    poster = assets.find((a) => a.id === c.posterAssetId),
    caption = assets.find((a) => a.id === c.captionAssetId);
  if (!desktop) errors.push("Upload a desktop creative.");
  if (
    desktop &&
    ((c.format === "video") !== (desktop.kind === "video") ||
      desktop.kind === "captions")
  )
    errors.push("The creative does not match the format.");
  if (desktop?.kind === "animated" && !desktop.fallbackUrl)
    errors.push("Animated artwork needs a static fallback.");
  if (c.format === "top" || c.format === "section") {
    if (!mobile) errors.push("Supply separate mobile artwork.");
  }
  const ratio = (asset: Asset, min: number, max: number) =>
    asset.height > 0 &&
    asset.width / asset.height >= min &&
    asset.width / asset.height <= max;
  if (c.format === "top") {
    if (desktop && !ratio(desktop, 7.5, 11))
      errors.push("Top desktop artwork must fit 728×90 or 970×90 geometry.");
    if (mobile && !ratio(mobile, 3.1, 6.5))
      errors.push("Top mobile artwork must fit 320×50 or 320×100 geometry.");
  }
  if (c.format === "section") {
    if (desktop && !ratio(desktop, 3.5, 4.2))
      errors.push("Section desktop artwork must fit 970×250 geometry.");
    if (mobile && !ratio(mobile, 1.1, 1.3))
      errors.push("Section mobile artwork must fit 300×250 geometry.");
  }
  if (
    c.format === "inline" &&
    ((desktop && !ratio(desktop, 1.1, 1.3)) ||
      (mobile && !ratio(mobile, 1.1, 1.3)))
  )
    errors.push(
      "In-article artwork must fit 300×250 geometry for readable lettering.",
    );
  if (mobile && !["static", "animated"].includes(mobile.kind))
    errors.push("Mobile artwork must be an image.");
  if (mobile?.kind === "animated" && !mobile.fallbackUrl)
    errors.push("Mobile animation needs a static fallback.");
  if (c.format === "video" && (!poster || poster.kind !== "static"))
    errors.push("Video needs a static poster.");
  if (
    c.format === "video" &&
    desktop &&
    Math.abs(desktop.width / desktop.height - 16 / 9) > 0.12
  )
    errors.push("Video must use a 16:9 frame.");
  if (c.meaningfulAudio && c.format === "video" && caption?.kind !== "captions")
    errors.push("Upload synchronized WebVTT captions.");
  if (!c.slots.some((s) => compatible(c.format, s)))
    errors.push("Choose a compatible placement.");
  if (!c.creativeReviewed)
    errors.push(
      "Review lettering, mobile readability, rights, captions and flashing before publishing.",
    );
  return errors;
}
/** One deterministic plan, shared by all public placements. */
export function planAds(
  campaigns: Campaign[],
  assets: Asset[],
  context: PageContext,
  now: Date,
) {
  if (context.preview) return [];
  const eligible = campaigns
    .filter(
      (c) =>
        effectiveStatus(c, now) === "live" &&
        c.data.pages.includes(context.page) &&
        (!c.data.categories.length ||
          (!!context.category &&
            c.data.categories.includes(context.category))) &&
        (!c.data.articleIds.length ||
          (!!context.articleId &&
            c.data.articleIds.includes(context.articleId))) &&
        !campaignReadiness(c.data, assets).length,
    )
    .sort(
      (a, b) =>
        b.data.priority - a.data.priority ||
        Date.parse(a.data.startsAt) - Date.parse(b.data.startsAt) ||
        a.id.localeCompare(b.id),
    );
  const selected: AdSelection[] = [];
  const used = new Set<string>();
  for (const slot of context.slots) {
    const campaign = eligible.find(
      (c) =>
        !used.has(c.id) &&
        c.data.slots.includes(slot) &&
        compatible(c.data.format, slot),
    );
    if (!campaign) continue;
    used.add(campaign.id);
    selected.push({
      campaign,
      slot,
      desktop: assets.find((a) => a.id === campaign.data.desktopAssetId)!,
      mobile: assets.find((a) => a.id === campaign.data.mobileAssetId) || null,
      poster: assets.find((a) => a.id === campaign.data.posterAssetId) || null,
      captions:
        assets.find((a) => a.id === campaign.data.captionAssetId) || null,
    });
    if (selected.length === MAX_ADS_PER_PAGE) break;
  }
  return selected;
}
