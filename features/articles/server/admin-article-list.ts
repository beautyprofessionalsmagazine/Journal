import "server-only";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { articlesTable as articles } from "../db/article-schema";
import { db } from "@/shared/lib/db";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
export type AdminListParams = Record<string, string | string[] | undefined>;
export async function getAdminArticleList(params: AdminListParams) {
  if (!(await hasAdminSession())) throw new Error("Sign in to view articles.");
  const single = (key: string) =>
    typeof params[key] === "string"
      ? (params[key] as string).slice(0, 200)
      : "";
  const q = single("q").trim(),
    status = single("status"),
    category = single("category"),
    sort = single("sort") || "updated";
  const conditions: SQL[] = [];
  if (q)
    conditions.push(
      or(ilike(articles.title, `%${q}%`), ilike(articles.author, `%${q}%`))!,
    );
  if (status === "draft" || status === "published")
    conditions.push(eq(articles.status, status));
  if (category) conditions.push(eq(articles.category, category));
  const [{ total }] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(articles)
    .where(and(...conditions));
  const pages = Math.max(1, Math.ceil(total / 20));
  const requested = Number(single("page"));
  const page = Math.max(
    1,
    Math.min(pages, Number.isSafeInteger(requested) ? requested : 1),
  );
  const order =
    sort === "title"
      ? asc(articles.title)
      : sort === "published"
        ? desc(articles.publishedAt)
        : desc(articles.updatedAt);
  const [rows, categories] = await Promise.all([
    db
      .select({
        id: articles.id,
        title: articles.title,
        author: articles.author,
        category: articles.category,
        status: articles.status,
        updatedAt: articles.updatedAt,
        views: articles.views,
        slug: articles.slug,
      })
      .from(articles)
      .where(and(...conditions))
      .orderBy(order, asc(articles.id))
      .limit(20)
      .offset((page - 1) * 20),
    db
      .selectDistinct({ name: articles.category })
      .from(articles)
      .orderBy(asc(articles.category)),
  ]);
  return {
    rows,
    categories: categories.map((c) => c.name),
    total,
    pages,
    page,
    q,
    status,
    category,
    sort,
  };
}
