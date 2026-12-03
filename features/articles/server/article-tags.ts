import "server-only";
import { sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/shared/lib/db";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
export async function getArticleTagOptions(): Promise<
  { name: string; count: number }[]
> {
  if (!(await hasAdminSession())) redirect("/admin/login");
  const rows = await db.execute(
    sql`select tag as name, count(*)::int as count from articles cross join lateral unnest(tags) as tag group by tag order by count(*) desc, tag asc`,
  );
  return rows.map((r) => ({ name: String(r.name), count: Number(r.count) }));
}
