import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { eq, getTableColumns, inArray } from "drizzle-orm";
import { db } from "@/shared/lib/db";
import { adAssets, adCampaigns, adAssetNames, adAssetEdges } from "../db/advertising-schema";
import {
  campaignSchema,
  campaignReadiness,
  planAds,
  rotation,
  rotationKey,
  turnAt,
  type Campaign,
  type Asset,
  type PageContext,
} from "../lib/model";
import { getPublishedLayout } from "@/features/site-layout/server/queries";
import { getLayoutInventory } from "@/features/site-layout/server/inventory";
import { homeAdSlots } from "@/features/site-layout/lib/home-ad-slots";
import { articleSetting } from "@/features/articles/server/article-placement";
import { getPublishedArticleBySlug } from "@/features/articles/server/article-queries";
import type { TiptapDocument } from "@/features/articles/types/article";
import { pageKeyForPath } from "@/features/site-layout/lib/pages";
import { articlePositions, templateSetting } from "../lib/article-slots";
import { signDelivery } from "./tokens";
async function readAssets(ids?: string[]) {
  const where = ids && inArray(adAssets.id, ids);
  try {
    return await db.select({
      ...getTableColumns(adAssets),
      edgeLeft: adAssetEdges.edgeLeft,
      edgeRight: adAssetEdges.edgeRight,
    }).from(adAssets)
      .leftJoin(adAssetEdges, eq(adAssetEdges.assetId, adAssets.id))
      .where(where);
  } catch (error) {
    // During a rolling deployment, missing edge metadata must not disable delivery.
    const e = error as { cause?: { code?: string }; code?: string };
    if ((e.cause?.code ?? e.code) !== "42P01") throw error;
    return db.select().from(adAssets).where(where);
  }
}

export async function readAdInventory() {
  try {
    const [campaignRows, assetRows] = await Promise.all([
      db.select().from(adCampaigns),
      readAssets(),
    ]);
    const campaigns = campaignRows.flatMap((row) => {
      const data = campaignSchema.safeParse(row.data);
      const draft = campaignSchema.safeParse(row.draft);
      return data.success &&
        ["draft", "active", "paused", "archived"].includes(row.state)
        ? [
            {
              ...row,
              data: data.data,
              draft: draft.success ? draft.data : null,
              state:
                row.state === "active" &&
                campaignReadiness(data.data, assetRows as Asset[]).length
                  ? "paused"
                  : row.state,
            } as Campaign,
          ]
        : [];
    });
    let names: { assetId: string; name: string }[] = [];
    try {
      names = await db.select().from(adAssetNames);
    } catch (error) {
      const code =
        (error as { cause?: { code?: string }; code?: string }).cause?.code ||
        (error as { code?: string }).code;
      if (code !== "42P01") throw error;
    }
    return {
      campaigns,
      assets: assetRows.map((asset) => ({
        ...asset,
        name: names.find((n) => n.assetId === asset.id)?.name,
      })) as Asset[],
      ready: true,
    };
  } catch {
    return { campaigns: [] as Campaign[], assets: [] as Asset[], ready: false };
  }
}
export async function pageAdContext(pathname: string): Promise<PageContext> {
  if (pathname.startsWith("/admin"))
    return { page: "other", slots: [], preview: true };
  const key = pageKeyForPath(pathname);
  if (
    !key ||
    !(
      ["home", "article", "articles"].includes(key) ||
      key.startsWith("category:")
    )
  )
    return { page: "other", slots: ["top"] };
  const [layout, inventory] = await Promise.all([
    getPublishedLayout(key),
    getLayoutInventory(),
  ]);
  const slots = homeAdSlots(layout, inventory);
  if (key === "home") return { page: "home", slots };
  if (key === "article") {
    const article = await getPublishedArticleBySlug(
      decodeURIComponent(pathname.slice(10).replace(/\/$/, "")),
    );
    if (!article) return { page: "article", slots: [] };
    const setting =
      templateSetting(layout.articleAdCount, slots) ??
      (await articleSetting(article.id));
    const body = articlePositions(
      article.contentJson as TiptapDocument,
      setting,
    );
    return {
      page: "article",
      articleId: article.id,
      category: article.category,
      slots: [...slots, ...body.slots],
      boundaries: body.boundaries,
    };
  }
  const { categoryConfigs } = await import(
    "@/features/categories/data/categories"
  );
  return {
    page: "category",
    category: categoryConfigs.find((c) => c.href === pathname)?.name,
    slots,
  };
}
// Avoid loading private drafts, library labels and unrelated assets on every public request.
async function publicInventory() {
  const { id, version, data, updatedAt } = adCampaigns;
  const rows = await db
    .select({ id, version, data, updatedAt })
    .from(adCampaigns)
    .where(eq(adCampaigns.state, "active"));
  const campaigns: Campaign[] = [];
  const ids = new Set<string>();
  for (const row of rows) {
    const parsed = campaignSchema.safeParse(row.data);
    if (!parsed.success) continue;
    const { desktopAssetId, wideAssetId, mobileAssetId } = parsed.data;
    if (!desktopAssetId || !wideAssetId || !mobileAssetId) continue;
    campaigns.push({ ...row, state: "active", data: parsed.data });
    ids.add(desktopAssetId).add(wideAssetId).add(mobileAssetId);
  }
  const assets = ids.size ? await readAssets([...ids]) : [];
  return { campaigns, assets: assets as Asset[] };
}

/** Request-scoped only; headers make every public route dynamic. No cross-request ad cache. */
export const getPublicAdPlan = cache(async () => {
  const path = (await headers()).get("x-journal-pathname") || "/";
  const context = await pageAdContext(path);
  if (context.preview || !context.slots.length) return [];
  const inventory = await publicInventory().catch(() => null);
  if (!inventory) return [];
  const now = new Date();
  return planAds(inventory.campaigns, inventory.assets, context, now).map(
    (ad) => ({
      ...ad,
      turns: ad.turns.map((turn) => ({
        ...turn,
        token: signDelivery(turn, ad.slot, now),
      })),
    }),
  );
});

// The published loop and UTC time determine the same turn on every replica.
// Keep a short-lived server snapshot, expiring exactly at a turn boundary.
// Never write on impressions or return private campaign data.
type LiveTurn = { key: string; campaignId: string | null; endsAt: number };
let live: LiveTurn | undefined;
let refreshAt = 0;
let pending: Promise<LiveTurn> | undefined;
export async function liveRotation(): Promise<LiveTurn> {
  const now = Date.now();
  if (live && now < refreshAt && now < live.endsAt) return live;
  pending ??= publicInventory()
    .then(({ campaigns, assets }) => {
      const loop = rotation(campaigns, assets);
      const time = Date.now();
      const turn = turnAt(
        loop.map((c) => c.data.rotationSeconds),
        time,
      );
      refreshAt = time + 2000;
      live = {
        key: rotationKey(loop),
        campaignId: loop[turn.index]?.id ?? null,
        endsAt: time + (turn.remaining || 2000),
      };
      return live;
    })
    .finally(() => {
      pending = undefined;
    });
  return pending;
}
