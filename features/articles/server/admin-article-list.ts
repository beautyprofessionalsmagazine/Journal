import "server-only";
import { readArticleSettings } from "./article-placement";
import { articleAdInfo } from "@/features/advertising/lib/article-slots";
import type { TiptapDocument } from "../types/article";
import { redirect } from "next/navigation";
import { and, asc, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { articlesTable as articles } from "../db/article-schema";
import { db } from "@/shared/lib/db";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
export type AdminListParams = Record<string, string | string[] | undefined>;
const selection = {
  id: articles.id,
  title: articles.title,
  author: articles.author,
  category: articles.category,
  status: articles.status,
  updatedAt: articles.updatedAt,
  createdAt: articles.createdAt,
  views: articles.views,
  manualViews: articles.manualViews,
  viewCountMode: articles.viewCountMode,
  slug: articles.slug,
  coverImage: articles.coverImage,
};
export async function getAdminArticleList(params: AdminListParams) {
  if (!(await hasAdminSession())) redirect("/admin/login");
  const single = (key: string) =>
    typeof params[key] === "string"
      ? (params[key] as string).slice(0, 200)
      : "";
  const q = single("q").trim(),
    category = single("category"),
    subcategory = single("subcategory");
  const status = ["draft", "published"].includes(single("status"))
    ? single("status")
    : "";
  const sort = ["title", "published", "oldest", "author", "views"].includes(
    single("sort"),
  )
    ? single("sort")
    : "updated";
  const date = single("date") === "created" ? "created" : "updated";
  const view = single("view") === "grid" ? "grid" : "list";
  const tab = single("tab") === "statistics" ? "statistics" : "articles";
  const conditions: SQL[] = [];
  if (q)
    conditions.push(
      or(
        ilike(articles.title, `%${q}%`),
        ilike(articles.author, `%${q}%`),
        sql`array_to_string(${articles.tags}, ', ') ilike ${`%${q}%`}`,
      )!,
    );
  if (category) conditions.push(eq(articles.category, category));
  if (subcategory) conditions.push(sql`${subcategory} = ANY(${articles.tags})`);
  // Filter totals share search/category scope, before applying a status.
  const [counts] = await db
    .select({
      all: sql<number>`count(*)::int`,
      draft: sql<number>`count(*) filter (where ${articles.status} = 'draft')::int`,
      published: sql<number>`count(*) filter (where ${articles.status} = 'published')::int`,
      views: sql<number>`coalesce(sum(${articles.views}),0)::float8`,
      manual: sql<number>`count(*) filter (where ${articles.viewCountMode} = 'manual')::int`,
    })
    .from(articles)
    .where(and(...conditions));
  if (status === "draft" || status === "published")
    conditions.push(eq(articles.status, status));
  const total =
    status === "draft"
      ? counts.draft
      : status === "published"
        ? counts.published
        : counts.all;
  const pages = Math.max(1, Math.ceil(total / 20));
  const requested = Number(single("page"));
  const page = Math.max(
    1,
    Math.min(pages, Number.isSafeInteger(requested) ? requested : 1),
  );
  const order =
    sort === "title"
      ? asc(articles.title)
      : sort === "author"
        ? asc(articles.author)
        : sort === "published"
          ? sql`${articles.publishedAt} desc nulls last`
          : sort === "oldest"
            ? asc(articles.updatedAt)
            : sort === "views" || tab === "statistics"
              ? desc(articles.views)
              : desc(articles.updatedAt);
  const [rows, categories, drafts, latest, draftTotal] = await Promise.all([
    db
      .select({ ...selection, body: articles.contentJson })
      .from(articles)
      .where(and(...conditions))
      .orderBy(order, asc(articles.id))
      .limit(20)
      .offset((page - 1) * 20),
    db
      .selectDistinct({ name: articles.category })
      .from(articles)
      .orderBy(asc(articles.category)),
    db
      .select(selection)
      .from(articles)
      .where(eq(articles.status, "draft"))
      .orderBy(desc(articles.updatedAt), asc(articles.id))
      .limit(4),
    db
      .select(selection)
      .from(articles)
      .orderBy(desc(articles.updatedAt), asc(articles.id))
      .limit(1),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(articles)
      .where(eq(articles.status, "draft")),
  ]);
  const settings = await readArticleSettings(rows.map((r) => r.id));
  return {
    rows: rows.map(({ body, ...row }) => {
      const { markers, max } = articleAdInfo(body as TiptapDocument);
      const saved = settings?.get(row.id);
      return {
        ...row,
        placement: {
          markers: markers.length,
          max,
          ready: settings !== null,
          mode: saved?.mode ?? ("auto" as const),
          count: Math.min(saved?.count ?? 1, max),
        },
      };
    }),
    categories: categories.map((c) => c.name),
    drafts,
    draftTotal: draftTotal[0].count,
    latest: latest[0],
    counts,
    total,
    pages,
    page,
    q,
    status,
    category,
    subcategory,
    sort,
    view,
    date,
    tab,
  };
}
