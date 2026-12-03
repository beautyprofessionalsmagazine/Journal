import "server-only";
import { redirect } from "next/navigation";
import { db } from "@/shared/lib/db";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { getCategorySettings } from "@/features/categories/server/category-settings";
import { articlesTable as a } from "../db/article-schema";
import { buildArticleStatistics } from "../lib/article-statistics";

export async function getArticleStatistics() {
  if (!(await hasAdminSession())) redirect("/admin/login");
  const [rows, settings] = await Promise.all([
    db
      .select({
        id: a.id,
        title: a.title,
        category: a.category,
        tags: a.tags,
        status: a.status,
        views: a.views,
        manualViews: a.manualViews,
        viewCountMode: a.viewCountMode,
      })
      .from(a),
    getCategorySettings(),
  ]);
  return buildArticleStatistics(rows, settings);
}
