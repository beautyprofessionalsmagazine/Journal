import "server-only";
import { inArray } from "drizzle-orm";
import { db } from "@/shared/lib/db";
import { articleAdSettings } from "../db/article-ad-schema";
import type { ArticleAdSetting } from "@/features/advertising/lib/article-slots";

export async function readArticleSettings(ids: string[]) {
  const settings = new Map<string, ArticleAdSetting>();
  if (!ids.length) return settings;
  try {
    const rows = await db
      .select()
      .from(articleAdSettings)
      .where(inArray(articleAdSettings.articleId, ids));
    for (const { articleId, mode, count } of rows)
      settings.set(articleId, { mode, count });
    return settings;
  } catch (error) {
    if ((error as { cause?: { code?: string } }).cause?.code === "42P01")
      return null;
    throw error;
  }
}

export async function articleSetting(
  id: string,
): Promise<ArticleAdSetting | undefined> {
  const settings = await readArticleSettings([id]);
  return settings
    ? (settings.get(id) ?? { mode: "auto", count: 1 })
    : undefined;
}
