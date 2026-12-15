import "server-only";
import { and, gte, lte, sql } from "drizzle-orm";
import { db } from "@/shared/lib/db";
import { adEvents } from "../db/advertising-schema";
export async function campaignTotals(now: Date) {
  try {
    return await db
      .select({
        id: adEvents.campaignId,
        delivered: sql<number>`count(*) filter (where ${adEvents.event}='delivered')::int`,
        clicks: sql<number>`count(*) filter (where ${adEvents.event}='click')::int`,
      })
      .from(adEvents)
      .where(
        and(
          gte(adEvents.createdAt, new Date(now.getTime() - 30 * 86400000)),
          lte(adEvents.createdAt, now),
        ),
      )
      .groupBy(adEvents.campaignId);
  } catch {
    return null;
  }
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
