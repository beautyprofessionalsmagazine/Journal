import "server-only";
import { and, gte, lte, sql } from "drizzle-orm";
import { db } from "@/shared/lib/db";
import { getPublishedLayout } from "@/features/site-layout/server/queries";
import { homeAdSlot } from "@/features/site-layout/lib/home-ad-slots";
import { sectionLabels } from "../lib/labels";
import { adEvents } from "../db/advertising-schema";
import { effectiveStatus, type Campaign } from "../lib/model";
import { type AdSlot } from "../lib/dashboard";
import { pageAdContext } from "./queries";

export async function readAdSlots(
  campaigns: Campaign[],
  now: Date,
): Promise<AdSlot[]> {
  const [layout, context] = await Promise.all([
    getPublishedLayout(),
    pageAdContext("/"),
  ]);
  const slots = [
    { value: "top", label: "Над шапкой журнала", available: true },
    ...layout.sections.map((s) => ({
      value: homeAdSlot(s),
      label: s.type === "adPlacement" ? s.name || "Рекламное место" : s.variant === "withAd" ? `Внутри: ${s.name || s.type}` : `После ${sectionLabels[s.type] || s.copy.title || s.type}`,
      available: context.slots.includes(homeAdSlot(s)),
    })),
    {
      value: "article:1",
      label: "Статья · первая пауза",
      available: true,
    },
    {
      value: "article:2",
      label: "Статья · вторая пауза",
      available: true,
    },
  ];
  return slots.map((slot) => ({
    ...slot,
    count: campaigns.filter(
      (c) =>
        ["live", "scheduled"].includes(effectiveStatus(c, now)) &&
        c.data.slots.includes(slot.value),
    ).length,
  }));
}
export async function readAdMeasurement(since: Date, now: Date) {
  const day = sql<string>`to_char(${adEvents.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`;
  try {
    const rows = await db
      .select({ day, event: adEvents.event, total: sql<number>`count(*)::int` })
      .from(adEvents)
      .where(and(gte(adEvents.createdAt, since), lte(adEvents.createdAt, now)))
      .groupBy(day, adEvents.event)
      .orderBy(day);
    return { ready: true, rows };
  } catch {
    return { ready: false, rows: [] };
  }
}
