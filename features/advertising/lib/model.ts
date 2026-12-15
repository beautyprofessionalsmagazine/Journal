import { z } from "zod";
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
    wideAssetId: z.uuid().nullable().default(null),
    rotationSeconds: z.number().int().min(10).max(60).default(25),
    rotationOrder: z.number().int().nonnegative().default(0),
    includeInRotation: z.boolean().optional(),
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
      .array(
        z
          .string()
          .regex(/^(top|(?:feed|home):[a-zA-Z0-9_-]{1,80}|article:[1-9]\d*)$/),
      )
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
  edgeLeft?: string | null;
  edgeRight?: string | null;
  name?: string;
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
  boundaries?: number[];
  preview?: boolean;
};
export const banners = [
  {
    key: "desktopAssetId",
    label: "Узкий баннер · ПК",
    short: "Узкий · ПК",
    sizes: [
      [728, 90],
      [970, 90],
    ],
    place: "Над шапкой",
  },
  {
    key: "wideAssetId",
    label: "Широкий баннер · ПК",
    short: "Широкий · ПК",
    sizes: [[970, 250]],
    place: "Между разделами и в статьях",
  },
  {
    key: "mobileAssetId",
    label: "Баннер для телефона",
    short: "Телефон",
    sizes: [
      [320, 100],
      [320, 50],
    ],
    place: "Все места на телефоне",
  },
] as const;
export type Banner = (typeof banners)[number];
export const dimensions = (banner: Banner, separator = " · ") =>
  banner.sizes.map(([w, h]) => w + "×" + h).join(separator);
export function fits(asset: Asset | undefined, banner: Banner) {
  return (
    !!asset &&
    (asset.kind === "static" ||
      (asset.kind === "animated" && !!asset.fallbackUrl)) &&
    banner.sizes.some(([w, h]) => asset.width === w && asset.height === h)
  );
}
export function requirements(c: CampaignInput, assets: Asset[]) {
  return [
    { key: "name", step: "basics", label: "Название", done: !!c.name.trim() },
    {
      key: "advertiser",
      step: "basics",
      label: "Рекламодатель",
      done: !!c.advertiser.trim(),
    },
    ...banners.map((b) => ({
      key: b.key,
      step: "creative",
      label: b.short,
      done: fits(
        assets.find((a) => a.id === c[b.key]),
        b,
      ),
    })),
    {
      key: "destination",
      step: "link",
      label: "Ссылка HTTPS",
      done: destinationSchema.safeParse(c.destination).success,
    },
    { key: "cta", step: "link", label: "Подпись ссылки", done: !!c.cta.trim() },
    {
      key: "alt",
      step: "link",
      label: "Описание баннера",
      done: !!c.alt.trim(),
    },
    {
      key: "creativeReviewed",
      step: "review",
      label: "Проверка баннеров",
      done: c.creativeReviewed,
    },
  ];
}
export function campaignReadiness(c: CampaignInput, assets: Asset[]) {
  return requirements(c, assets)
    .filter((r) => !r.done)
    .map((r) => r.label);
}
export function rotation(campaigns: Campaign[], assets: Asset[]) {
  return campaigns
    .filter(
      (c) => c.state === "active" && !campaignReadiness(c.data, assets).length,
    )
    .sort(
      (a, b) =>
        a.data.rotationOrder - b.data.rotationOrder || a.id.localeCompare(b.id),
    );
}
export function loopSeconds(loop: Campaign[]) {
  return loop.reduce((total, c) => total + c.data.rotationSeconds, 0);
}
export function turnAt(durations: number[], utcMs: number) {
  const total = durations.reduce((a, b) => a + b, 0) * 1000;
  let elapsed = utcMs % total;
  for (const [index, seconds] of durations.entries()) {
    const duration = seconds * 1000;
    if (elapsed < duration)
      return {
        index,
        progress: elapsed / duration,
        remaining: duration - elapsed,
      };
    elapsed -= duration;
  }
  return { index: 0, progress: 0, remaining: 0 };
}

// Only published display fields cross the public client boundary.
export type AdTurn = {
  campaign: Pick<Campaign, "id" | "version"> & {
    data: Pick<
      CampaignInput,
      "advertiser" | "paid" | "destination" | "alt" | "cta" | "rotationSeconds"
    >;
  };
  desktop: Asset;
  mobile: Asset;
  token?: string;
};
export type AdSelection = {
  slot: string;
  afterBlock?: number;
  turns: AdTurn[];
  serverTime: number;
};
export function planAds(
  campaigns: Campaign[],
  assets: Asset[],
  context: PageContext,
  now: Date,
): AdSelection[] {
  if (context.preview) return [];
  const loop = rotation(campaigns, assets);
  if (!loop.length) return [];
  const byId = new Map(assets.map((a) => [a.id, a]));
  return [...new Set(context.slots)].map((slot) => ({
    slot,
    afterBlock: slot.startsWith("article:") ? context.boundaries?.[Number(slot.slice(8))-1] : undefined,
    serverTime: now.getTime(),
    turns: loop.map(({ id, version, data }) => {
      const { advertiser, paid, destination, alt, cta, rotationSeconds } = data;
      return {
        campaign: {
          id,
          version,
          data: { advertiser, paid, destination, alt, cta, rotationSeconds },
        },
        desktop: byId.get(
          (slot === "top" ? data.desktopAssetId : data.wideAssetId)!,
        )!,
        mobile: byId.get(data.mobileAssetId!)!,
      };
    }),
  }));
}

export function rotationKey(loop: Pick<Campaign, "id" | "version">[]) {
  return loop.map((c) => c.id + "." + c.version).join(",");
}
