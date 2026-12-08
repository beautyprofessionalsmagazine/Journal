import { redirect } from "next/navigation";
import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/shared/lib/db";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
export type TrafficDay = { day: string; views: number; previous: number };
export type TrafficPage = { path: string; views: number; activeMs: number };
export async function getTraffic(days: number) {
  if (!(await hasAdminSession())) redirect("/admin/login");
  const end = new Date();
  end.setUTCHours(24, 0, 0, 0);
  const start = new Date(end.getTime() - days * 86400000),
    previous = new Date(start.getTime() - days * 86400000);
  const empty = {
    ready: false,
    views: 0,
    previous: 0,
    averageMs: 0,
    readingMs: 0,
    readingCount: 0,
    series: [] as TrafficDay[],
    pages: [] as TrafficPage[],
    devices: [] as { device: string; views: number }[],
  };
  try {
    const [daily, pages, devices, totals] = await Promise.all([
      db.execute<{ day: string; views: number }>(
        sql`select to_char(created_at at time zone 'UTC','YYYY-MM-DD') as day,count(*)::integer as views from journal_page_visits where created_at>=${previous.toISOString()} and created_at<${end.toISOString()} group by 1 order by 1`,
      ),
      db.execute<TrafficPage>(
        sql`select path,count(*)::integer as views,round(avg(active_ms))::integer as "activeMs" from journal_page_visits where created_at>=${start.toISOString()} and created_at<${end.toISOString()} group by path order by views desc limit 15`,
      ),
      db.execute<{ device: string; views: number }>(
        sql`select device,count(*)::integer as views from journal_page_visits where created_at>=${start.toISOString()} and created_at<${end.toISOString()} group by device`,
      ),
      db.execute<{
        averageMs: number;
        readingMs: number;
        readingCount: number;
      }>(
        sql`select coalesce(round(avg(active_ms)),0)::integer as "averageMs",coalesce(round(avg(active_ms) filter(where path like '/articles/%')),0)::integer as "readingMs",count(*) filter(where path like '/articles/%')::integer as "readingCount" from journal_page_visits where created_at>=${start.toISOString()} and created_at<${end.toISOString()}`,
      ),
    ]);
    const values = new Map(daily.map((d) => [d.day, Number(d.views)]));
    const series = Array.from({ length: days }, (_, i) => {
      const day = new Date(start.getTime() + i * 86400000)
          .toISOString()
          .slice(0, 10),
        prev = new Date(previous.getTime() + i * 86400000)
          .toISOString()
          .slice(0, 10);
      return {
        day,
        views: values.get(day) || 0,
        previous: values.get(prev) || 0,
      };
    });
    return {
      ready: true,
      views: series.reduce((s, d) => s + d.views, 0),
      previous: series.reduce((s, d) => s + d.previous, 0),
      ...totals[0],
      series,
      pages: [...pages],
      devices: [...devices],
    };
  } catch {
    return empty;
  }
}
